import { useEffect, useMemo, useRef, useState } from 'react';
import { analyze } from '../engine';
import type { AnalysisResult, ProjectType } from '../engine';
import type { WorkerRequest, WorkerResponse } from '../worker/analyze.worker';

export const SYNC_THRESHOLD = 8_000;

/** A review that has not finished by now is stopped, so a strange paste can never leave the page waiting for ever. */
export const ANALYSIS_TIMEOUT_MS = 15_000;
export const ANALYSIS_TIMEOUT_MESSAGE =
  'This request is taking too long to review. Try pasting only the parts that matter, or review it in smaller pieces.';

export type AnalysisStatus = 'idle' | 'running' | 'done' | 'error';

export interface UseAnalysisResult {
  status: AnalysisStatus;
  result: AnalysisResult | null;
  error: string | null;
}

export function useAnalysis(request: string, typeOverride?: ProjectType): UseAnalysisResult {
  const isAsync = request.length > SYNC_THRESHOLD;
  const syncState = useMemo((): UseAnalysisResult => {
    if (!request) return { status: 'idle', result: null, error: null };
    if (isAsync) return { status: 'running', result: null, error: null };
    try {
      const result = analyze(request, { projectType: typeOverride });
      return { status: 'done', result, error: null };
    } catch (err) {
      return {
        status: 'error',
        result: null,
        error: err instanceof Error ? err.message : 'Something went wrong while reviewing this text.',
      };
    }
  }, [request, typeOverride, isAsync]);

  const [asyncState, setAsyncState] = useState<UseAnalysisResult>({ status: 'idle', result: null, error: null });
  const runIdRef = useRef(0);

  useEffect(() => {
    if (!request || !isAsync) return;
    const runId = ++runIdRef.current;

    if (typeof Worker === 'undefined') {
      try {
        const result = analyze(request, { projectType: typeOverride });
        if (runIdRef.current === runId) setAsyncState({ status: 'done', result, error: null });
      } catch (err) {
        if (runIdRef.current === runId) {
          setAsyncState({
            status: 'error',
            result: null,
            error: err instanceof Error ? err.message : 'Something went wrong while reviewing this text.',
          });
        }
      }
      return;
    }

    setAsyncState({ status: 'running', result: null, error: null });
    let worker: Worker | null = null;
    let watchdog: number | null = null;
    const stopWatchdog = (): void => {
      if (watchdog !== null) window.clearTimeout(watchdog);
      watchdog = null;
    };
    try {
      worker = new Worker(new URL('../worker/analyze.worker.ts', import.meta.url), { type: 'module' });
      watchdog = window.setTimeout(() => {
        if (runIdRef.current !== runId) return;
        worker?.terminate();
        setAsyncState({ status: 'error', result: null, error: ANALYSIS_TIMEOUT_MESSAGE });
      }, ANALYSIS_TIMEOUT_MS);
      worker.addEventListener('message', (event: MessageEvent<WorkerResponse>) => {
        if (event.data.id !== runId || runIdRef.current !== runId) return;
        stopWatchdog();
        if ('error' in event.data) {
          setAsyncState({ status: 'error', result: null, error: event.data.error });
        } else {
          setAsyncState({ status: 'done', result: event.data.result, error: null });
        }
        worker?.terminate();
      });
      worker.addEventListener('error', () => {
        if (runIdRef.current !== runId) return;
        stopWatchdog();
        try {
          const result = analyze(request, { projectType: typeOverride });
          setAsyncState({ status: 'done', result, error: null });
        } catch (err) {
          setAsyncState({
            status: 'error',
            result: null,
            error: err instanceof Error ? err.message : 'Something went wrong while reviewing this text.',
          });
        }
        worker?.terminate();
      });
      const msg: WorkerRequest = { id: runId, input: request, options: { projectType: typeOverride } };
      worker.postMessage(msg);
    } catch {
      try {
        const result = analyze(request, { projectType: typeOverride });
        if (runIdRef.current === runId) setAsyncState({ status: 'done', result, error: null });
      } catch (err) {
        if (runIdRef.current === runId) {
          setAsyncState({
            status: 'error',
            result: null,
            error: err instanceof Error ? err.message : 'Something went wrong while reviewing this text.',
          });
        }
      }
    }

    return () => {
      stopWatchdog();
      worker?.terminate();
    };
  }, [request, typeOverride, isAsync]);

  return isAsync ? asyncState : syncState;
}
