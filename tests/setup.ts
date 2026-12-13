import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// jsdom has no canvas. axe-core probes it for icon-font checks and jsdom logs a "Not implemented"
// notice each time. Returning null is the documented way to say "no canvas here".
if (typeof HTMLCanvasElement !== 'undefined') {
  HTMLCanvasElement.prototype.getContext = () => null;
}

afterEach(() => {
  cleanup();
});

// jsdom has no modal dialog support. This minimal stand-in sets and clears the open attribute.
if (typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal !== 'function') {
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
    this.dispatchEvent(new Event('close'));
  };
}
