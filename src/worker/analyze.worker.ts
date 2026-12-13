import { analyze } from '../engine';
import type { AnalysisResult, AnalyzeOptions } from '../engine';

export interface WorkerRequest {
  id: number;
  input: string;
  options: AnalyzeOptions;
}

export type WorkerResponse =
  | { id: number; result: AnalysisResult }
  | { id: number; error: string };

self.addEventListener('message', (event: MessageEvent<WorkerRequest>) => {
  const { id, input, options } = event.data;
  try {
    const result = analyze(input, options);
    self.postMessage({ id, result } satisfies WorkerResponse);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Analysis failed.';
    self.postMessage({ id, error: message } satisfies WorkerResponse);
  }
});
