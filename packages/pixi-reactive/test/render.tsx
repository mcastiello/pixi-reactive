import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, vi } from 'vitest';

export { act };

const roots = new Map<HTMLElement, Root>();

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

/** Provides just the canvas operations Pixi uses during jsdom tests. Only the 2D context is available. */
function fakeCanvasContext(this: HTMLCanvasElement, type: string) {
  if (type !== '2d') return null;

  return {
    canvas: this,
    /** Accepts canvas fill operations without drawing pixels. */
    fillRect() {},
    /** Accepts canvas clear operations without clearing pixel data. */
    clearRect() {},
    /** Returns deterministic blank pixels for text measurement code that reads the canvas. */
    getImageData: () => ({ data: new Uint8ClampedArray(16) }),
    /** Returns fixed-width glyph measurements independent of system fonts. */
    measureText: (text: string) => ({
      width: text.length * 8,
      actualBoundingBoxAscent: 12,
      actualBoundingBoxDescent: 4,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: text.length * 8,
    }),
  };
}

beforeEach(/** Installs the missing canvas interfaces before each test. */ () => {
  vi.stubGlobal('CanvasRenderingContext2D', /** Represents the 2D context constructor Pixi checks in jsdom. */ class {});
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(fakeCanvasContext as typeof HTMLCanvasElement.prototype.getContext);
});

afterEach(/** Unmounts remaining React roots and restores test globals. */ () => {
  for (const [host, root] of roots) {
    act(/** Flushes cleanup for this tracked React root. */ () => root.unmount());
    host.remove();
  }
  roots.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

/**
 * Mounts a React element into an isolated test host and tracks the root for cleanup.
 * @param element - Element to mount.
 * @returns The host, a rerender helper, and an idempotent unmount helper.
 */
export function render(element: React.ReactElement) {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  roots.set(host, root);

  /** Renders a new element into the same root and flushes effects before returning. */
  const update = (next: React.ReactElement) => {
    act(/** Renders the next element and flushes its effects. */ () => root.render(next));
  };

  update(element);
  return {
    host,
    update,
    /** Unmounts the React root and removes the host if this fixture still owns it. */
    unmount() {
      if (!roots.delete(host)) return;
      act(/** Flushes unmount effects for the current root. */ () => root.unmount());
      host.remove();
    },
  };
}

/**
 * Runs a hook inside a tiny probe component to expose its latest result to tests.
 * @param callback - Hook invocation that receives the fixture props.
 * @param props - Initial props passed to the probe.
 * @param wrap - Optional wrapper that supplies the hook's context providers.
 * @returns The current hook value and helpers to update props or unmount the probe.
 */
export function renderHook<T, Props>(
  callback: (props: Props) => T,
  props: NoInfer<Props>,
  wrap: (element: React.ReactElement) => React.ReactElement = /** Passes through the probe when a test supplies no wrapper. */ (element) => element,
) {
  let current: T;
  /** Calls the hook during React rendering and saves its return value for assertions. */
  const Probe = ({ value }: { value: Props }) => {
    current = callback(value);
    return null;
  };

  const view = render(wrap(<Probe value={props} />));
  return {
    /** Returns the value produced by the most recent probe render. */
    get current() {
      return current;
    },
    /** Rerenders the probe with new props while keeping the hook mounted. */
    update(next: Props) {
      view.update(wrap(<Probe value={next} />));
    },
    /** Unmounts the probe and releases its test host. */
    unmount: view.unmount,
  };
}

/** Creates a typed spy for the single-alias Pixi asset-loader overload used by the tests. */
export function spyOnAssetLoad(assets: {
  /** Loads one asset by alias. */
  load(name: string): Promise<unknown>
}) {
  return vi.spyOn(assets, 'load');
}

/** Imports Pixi with the jsdom canvas shim installed during module evaluation, then restores the previous canvas method. */
export async function importPixiWithCanvas() {
  const realGetContext = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = fakeCanvasContext as typeof realGetContext;
  try {
    return await import('pixi.js');
  } finally {
    HTMLCanvasElement.prototype.getContext = realGetContext;
  }
}
