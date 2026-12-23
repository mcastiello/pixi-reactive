// @vitest-environment jsdom
import React, { act, StrictMode } from 'react';
import { beforeEach, expect, it, vi } from 'vitest';
import { importPixiWithCanvas, render, renderHook, spyOnAssetLoad } from './render';

const renderer = vi.hoisted(/** Creates the renderer spies before Vitest loads the mocked module. */ () => ({
  init: vi.fn(),
  resize: vi.fn(),
  render: vi.fn(),
  destroy: vi.fn(),
  background: { color: 0, alpha: 0 },
}));

vi.mock('pixi.js', /** Uses real Pixi objects and replaces only the WebGL renderer. */ async (importOriginal) => {
  const original = await importOriginal<typeof import('pixi.js')>();
  return {
    ...original,
    /** Provides observable WebGL renderer lifecycle calls and screen dimensions without requiring a GPU context in jsdom. */
    WebGLRenderer: class {
      background = renderer.background;
      screen = { width: 0, height: 0 };
      render = renderer.render;
      destroy = renderer.destroy;

      /** Records the initial dimensions before returning the test-controlled initialization result. */
      init(options: { width: number; height: number }) {
        this.screen = { width: options.width, height: options.height };
        return renderer.init(options);
      }

      /** Updates the mock screen dimensions and records the resize for assertions. */
      resize(width: number, height: number) {
        this.screen = { width, height };
        renderer.resize(width, height);
      }
    },
  };
});

const PIXI = await importPixiWithCanvas();
const { PixiCanvas, Overflow, PixiContainer, PixiSprite, RenderingContext, SpeedContext } = await import('../src');
const { useRenderingContext } = await import('../src/hooks');

beforeEach(/** Clears renderer state shared by the test cases. */ () => {
  renderer.init.mockReset();
  renderer.resize.mockReset();
  renderer.render.mockReset();
  renderer.destroy.mockReset();
});

it('renders a retina scene, reports frame and asset events and disposes resources', /** Checks that the implementation renders a retina scene, reports frame and asset events and disposes resources. */ async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 180, 90));
  vi.spyOn(PIXI.Assets, 'add').mockImplementation(/** Prevents alias registration from issuing real asset requests. */ () => {});
  spyOnAssetLoad(PIXI.Assets).mockResolvedValue(PIXI.Texture.WHITE);

  const ticker = PIXI.Ticker.shared;
  const originalAutoStart = ticker.autoStart;
  ticker.stop();
  ticker.autoStart = false;
  const onUpdate = vi.fn();
  const onResize = vi.fn();
  const onLoadProgress = vi.fn();
  const onAllTexturesLoaded = vi.fn();
  const onAfterRender = vi.fn();

  const view = render(
    <PixiCanvas id="stage" className="game" retina overflow={Overflow.None}
      onResize={onResize} onUpdate={onUpdate} onAfterRender={onAfterRender}
      onLoadProgress={onLoadProgress} onAllTexturesLoaded={onAllTexturesLoaded}
      textures={{ canvasShip: '/ship.png' }}
    >
      <PixiContainer name="scene" />
    </PixiCanvas>,
  );

  try {
    await act(/** Flushes canvas initialization and asset resolution before assertions. */ async () => {});
    const canvas = view.host.querySelector<HTMLCanvasElement>('canvas#stage')!;
    expect(canvas.className).toBe('game');
    expect([canvas.width, canvas.height]).toEqual([360, 180]);
    expect([canvas.style.width, canvas.style.height]).toEqual(['180px', '90px']);
    expect(view.host.querySelector<HTMLElement>('.pixi-children-root')?.style.overflow).toBe('hidden');
    expect(renderer.init).toHaveBeenCalledWith(expect.objectContaining({ canvas, antialias: true }));
    expect(onAfterRender).toHaveBeenCalled();
    expect(onResize).toHaveBeenLastCalledWith({ width: 360, height: 180 });

    onUpdate.mockClear();
    ticker.lastTime = 0;
    act(/** Advances a deterministic Pixi frame. */ () => ticker.update(20));
    expect(onUpdate).toHaveBeenCalledOnce();
    const [stage] = renderer.render.mock.calls.at(-1)!;
    expect(stage.getChildByLabel('scene')).toBeInstanceOf(PIXI.Container);
    expect(onLoadProgress).toHaveBeenCalledExactlyOnceWith(100);
    expect(onAllTexturesLoaded).toHaveBeenCalledWith({ canvasShip: PIXI.Texture.WHITE });

    view.unmount();
    expect(renderer.destroy).toHaveBeenCalledOnce();
  } finally {
    view.unmount();
    ticker.autoStart = originalAutoStart;
  }
});

it.each([
  [Overflow.Horizontal, 'overflowY'],
  [Overflow.Vertical, 'overflowX'],
] as const)('clips the configured canvas axis in mode %s', /** Checks the expected clipping axis for each overflow mode. */ async (overflow, property) => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 90, 60));
  const onInteractionUpdate = vi.fn();
  const view = render(<PixiCanvas width={90} height={60} id="clipped-canvas"
    background={0x224466} overflow={overflow} onInteractionUpdate={onInteractionUpdate} retina={false}
    filterArea={{ x: 10, y: 12, width: 40, height: 45 }} />);
  await act(/** Waits for the renderer to apply the canvas background. */ async () => {});
  expect(view.host.querySelector<HTMLElement>('.pixi-children-root')?.style[property]).toBe('hidden');
  expect(onInteractionUpdate).toHaveBeenCalledWith({ x: 0, y: 0, over: false, selected: false });
  const canvas = view.host.querySelector<HTMLCanvasElement>('#clipped-canvas');
  expect([canvas?.width, canvas?.height]).toEqual([90, 60]);
  expect(renderer.background).toEqual({ color: 0x224466, alpha: 1 });
});

it('reports canvas coordinates for pointer events from a nested HTML overlay', /** Checks the public pointer callback against the displayed canvas position and backing size. */ async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 180, 90));
  const onInteractionUpdate = vi.fn();
  const view = render(
    <PixiCanvas retina onInteractionUpdate={onInteractionUpdate}>
      <div><button type="button">Overlay</button></div>
    </PixiCanvas>,
  );
  await act(/** Waits for the canvas to acquire its backing dimensions. */ async () => {});
  const canvas = view.host.querySelector('canvas')!;
  const overlay = view.host.querySelector('button')!;
  vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(140, 90, 120, 60));

  act(/** Dispatches the actual React capture events from the overlay. */ () => {
    const position = { bubbles: true, clientX: 155, clientY: 105 };
    overlay.dispatchEvent(new MouseEvent('pointerover', position));
    overlay.dispatchEvent(new MouseEvent('pointermove', position));
  });

  expect(onInteractionUpdate).toHaveBeenLastCalledWith({ x: 45, y: 45, over: true, selected: false });
  onInteractionUpdate.mockClear();

  act(/** Moves between two descendants of the same canvas wrapper. */ () => {
    overlay.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: canvas }));
  });
  expect(onInteractionUpdate).not.toHaveBeenCalled();

  act(/** Leaves the scene while retaining the last canvas position. */ () => {
    canvas.dispatchEvent(new MouseEvent('pointerout', { bubbles: true, relatedTarget: document.body }));
  });
  expect(onInteractionUpdate).toHaveBeenLastCalledWith({ x: 45, y: 45, over: false, selected: false });
});

it('uses the new dimensions when a canvas resizes during WebGL initialization', /** Checks that the implementation uses the new dimensions when a canvas resizes during WebGL initialization. */ async () => {
  /** Completes renderer initialization after the fixture has changed the canvas size. */
  let finish: () => void = () => {};
  renderer.init.mockReturnValue(new Promise<void>(/** Captures the resolver for the pending resize-case initialization. */ (resolve) => {
    finish = resolve;
  }));
  const canvas = document.createElement('canvas');
  canvas.width = 100;
  canvas.height = 50;
  const context = renderHook(/** Mounts the rendering hook against the controllable canvas. */ () => useRenderingContext(canvas, 0), undefined);
  await act(/** Lets the hook start renderer initialization. */ async () => {});
  expect(renderer.init).toHaveBeenCalledWith(expect.objectContaining({ width: 100, height: 50 }));
  canvas.width = 220;
  canvas.height = 90;
  await act(/** Resolves initialization after changing the canvas dimensions. */ async () => finish());
  expect(renderer.resize).toHaveBeenCalledExactlyOnceWith(220, 90);
  expect(context.current).toMatchObject({ width: 220, height: 90, renderId: 1 });
});

it('destroys a renderer if its initialization finishes after unmount', /** Checks that the implementation destroys a renderer if its initialization finishes after unmount. */ async () => {
  /** Completes renderer initialization after React has unmounted the canvas. */
  let finish: () => void = () => {};
  renderer.init.mockReturnValue(new Promise<void>(/** Captures the resolver for the pending unmount-case initialization. */ (resolve) => {
    finish = resolve;
  }));
  const context = renderHook(/** Mounts the hook before testing unmount during initialization. */ () => useRenderingContext(document.createElement('canvas'), 0), undefined);
  await act(/** Waits for the asynchronous initialization to start. */ async () => {});
  expect(renderer.init).toHaveBeenCalledOnce();
  context.unmount();
  await act(/** Finishes initialization after the React owner has unmounted. */ async () => finish());
  expect(renderer.render).not.toHaveBeenCalled();
  expect(renderer.destroy).toHaveBeenCalledOnce();
});

it('preserves nested display objects when React StrictMode replays setup', /** Checks that the implementation preserves nested display objects when React StrictMode replays setup. */ async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 50));
  const view = render(<StrictMode>
    <PixiCanvas><PixiSprite name="ship"><PixiContainer name="cargo" /></PixiSprite></PixiCanvas>
  </StrictMode>);
  await act(/** Flushes initialization and the StrictMode effect replay. */ async () => {});
  expect(renderer.init).toHaveBeenCalledOnce();
  const [stage] = renderer.render.mock.calls.at(-1)!;
  const ship = stage.getChildByLabel('ship');
  const cargo = ship.getChildByLabel('cargo');
  expect(cargo.parent).toBe(ship);
  expect(ship.destroyed).toBe(false);
  view.unmount();
  await act(/** Flushes deferred Pixi disposal after React unmounts. */ async () => {});
  expect(ship.destroyed).toBe(true);
  expect(cargo.destroyed).toBe(true);
  expect(renderer.destroy).toHaveBeenCalledOnce();
});

it('starts at speed zero and coalesces invalidation and resize while paused', /** Checks drawing without advancing animation. */ async () => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 50));
  const ticker = PIXI.Ticker.shared;
  const originalAutoStart = ticker.autoStart;
  ticker.stop();
  ticker.autoStart = false;
  const onUpdate = vi.fn();
  let scene = null as React.ContextType<typeof RenderingContext> | null;

  /** Captures the canvas renderer and exposes its current playback speed. */
  function Probe() {
    scene = React.useContext(RenderingContext);
    const { speed } = React.useContext(SpeedContext);
    return <span data-speed={speed} />;
  }

  const view = render(<PixiCanvas speed={0} onUpdate={onUpdate}><Probe /></PixiCanvas>);
  try {
    await act(/** Waits for the initial paused scene to draw. */ async () => {});
    expect(view.host.querySelector('[data-speed]')?.getAttribute('data-speed')).toBe('0');
    expect(renderer.render).toHaveBeenCalledOnce();
    renderer.render.mockClear();
    onUpdate.mockClear();

    act(/** Processes an idle paused tick. */ () => {
      ticker.lastTime = 0;
      ticker.update(20);
    });
    expect(renderer.render).not.toHaveBeenCalled();

    act(/** Coalesces two updates into a single paused redraw. */ () => {
      scene?.update();
      scene?.update();
      ticker.update(40);
    });
    expect(renderer.render).toHaveBeenCalledOnce();
    expect(onUpdate).not.toHaveBeenCalled();

    act(/** Resizes the backing buffer while playback remains paused. */ () => {
      view.host.querySelector('canvas')!.width = 120;
      ticker.update(60);
    });
    expect(renderer.resize).toHaveBeenCalledWith(120, 50);
    expect(renderer.render).toHaveBeenCalledTimes(2);
    expect(onUpdate).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    ticker.autoStart = originalAutoStart;
  }
});

it('reports failed WebGL initialization and disposes the partially initialized renderer', /** Checks that the implementation reports failed WebGL initialization and disposes the partially initialized renderer. */ async () => {
  const error = new Error('WebGL unavailable');
  const report = vi.spyOn(console, 'error').mockImplementation(/** Suppresses the expected initialization error in test output. */ () => {});
  renderer.init.mockRejectedValueOnce(error);
  const canvas = document.createElement('canvas');
  const context = renderHook(/** Starts WebGL initialization against the error fixture. */ () => useRenderingContext(canvas, 0), undefined);
  await act(/** Flushes the failed initialization promise. */ async () => {});
  expect(report).toHaveBeenCalledExactlyOnceWith('Unable to initialize the PixiJS renderer.', error);
  expect(renderer.destroy).toHaveBeenCalledOnce();
  expect(renderer.render).not.toHaveBeenCalled();
  expect(context.current.getTexture(new PIXI.Container(), 30, 20)).toBeUndefined();
});
