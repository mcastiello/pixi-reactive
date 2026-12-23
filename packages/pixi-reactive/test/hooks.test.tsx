// @vitest-environment jsdom
import React, { act } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { importPixiWithCanvas, renderHook, spyOnAssetLoad } from './render';

const PIXI = await importPixiWithCanvas();
const { AnimationContext, ImpactContext, ParentContext, RenderingContext, TextureContext, defaultParentContext } = await import('../src/contexts');
const {
  useAnimatedEffect,
  useAnimatedProgress,
  useAnimationContext,
  useElement,
  useFrameAnimation,
  useId,
  useImpactContext,
  useImpactDetection,
  useKeyboard,
  useLoadedTexture,
  usePointsContext,
  usePointerContext,
  usePropsContext,
  useSpeedContext,
  useTextureContext,
  useUpdatedProps,
} = await import('../src/hooks');

/**
 * Dispatches a cancelable keyboard event through React's test scheduler.
 * @param type - Keyboard event name, such as keydown or keyup.
 * @param key - Browser key value carried by the event.
 * @param options - Optional modifiers or event overrides.
 * @returns The dispatched event for assertions about default prevention.
 */
function keyEvent(type: string, key: string, options: KeyboardEventInit = {}) {
  const event = new KeyboardEvent(type, { key, cancelable: true, ...options });
  act(/** Dispatches the synthetic key event and flushes subscribed hooks. */ () => {
    window.dispatchEvent(event);
  });
  return event;
}

describe('identity, props, and scene objects', /** Groups tests for identity, props, and scene objects. */ () => {
  it('uses the supplied ID and keeps a generated ID stable across renders', /** Checks that the implementation uses the supplied ID and keeps a generated ID stable across renders. */ () => {
    const id = renderHook(/** Reads the ID hook with an optionally named test prop. */ ({ name }: { name?: string; extra?: boolean }) => useId(name), { name: undefined });
    const first = id.current;
    expect(first).toMatch(/^[a-f0-9-]{36}$/);
    id.update({ extra: true });
    expect(id.current).toBe(first);
    id.update({ name: 'ship' });
    expect(id.current).toBe('ship');
  });

  it('keeps explicit overrides while accepting other prop updates', /** Checks that the implementation keeps explicit overrides while accepting other prop updates. */ () => {
    const initial = { x: 2, visible: true };
    const props = renderHook(usePropsContext<typeof initial>, initial);
    expect(props.current.properties).toEqual(initial);
    act(/** Publishes a programmatic x-coordinate override. */ () => props.current.updateProperties({ x: 9 }));
    expect(props.current.properties).toEqual({ x: 9, visible: true });
    props.update({ x: 2, visible: false });
    expect(props.current.properties).toEqual({ x: 9, visible: false });
  });

  it('records changed and removed properties for Pixi updates', /** Checks that the implementation records changed and removed properties for Pixi updates. */ () => {
    const props = renderHook(useUpdatedProps<{ x?: number; visible?: boolean }>, { x: 1, visible: true });
    expect([...props.current]).toEqual([['x', 1], ['visible', true]]);
    props.update({ x: 2 });
    expect([...props.current]).toEqual([['x', 2], ['visible', undefined]]);
  });

  it('parents a stable Pixi element and destroys it on unmount', /** Checks that the implementation parents a stable Pixi element and destroys it on unmount. */ async () => {
    const parent = new PIXI.Container();
    const child = new PIXI.Container();
    const destroy = vi.spyOn(child, 'destroy');
    const firstUpdate = vi.fn();
    const element = renderHook(useElement<InstanceType<typeof PIXI.Container>>, child, /** Supplies the parent container and render-invalidation spy to the probe. */ (probe) => (
      <ParentContext.Provider value={{ ...defaultParentContext, parent }}>
        <RenderingContext.Provider value={{
          stage: parent,
          width: 20,
          height: 30,
          renderId: 0,
          /** Represents a renderer context with no texture generator for the element-attachment fixture. */
          getTexture: () => undefined,
          update: firstUpdate,
        }}>
          {probe}
        </RenderingContext.Provider>
      </ParentContext.Provider>
    ));
    expect(parent.children).toEqual([child]);
    expect(firstUpdate).toHaveBeenCalledOnce();
    element.update(new PIXI.Container());
    expect(element.current).toBe(child);
    element.unmount();
    expect(parent.children).toHaveLength(0);
    await act(/** Waits for deferred Pixi disposal after unmount. */ async () => {});
    expect(destroy).toHaveBeenCalledOnce();
  });

  it('resolves both named and directly supplied textures', /** Checks that the implementation resolves both named and directly supplied textures. */ () => {
    const named = new PIXI.Texture();
    const direct = new PIXI.Texture();
    const texture = renderHook(useLoadedTexture, 'ship' as string | typeof direct, /** Supplies a named texture to the resolution hook. */ (probe) => (
      <TextureContext.Provider value={{ textures: { ship: named }, resources: {} }}>
        {probe}
      </TextureContext.Provider>
    ));
    expect(texture.current).toBe(named);
    texture.update(direct);
    expect(texture.current).toBe(direct);
  });

  it('resolves loaded resources and normalized animation frame names', /** Checks that the implementation resolves loaded resources and normalized animation frame names. */ async () => {
    const first = new PIXI.Texture();
    const second = new PIXI.Texture();
    const animation = Object.assign(new PIXI.Spritesheet(first, { frames: {}, meta: { scale: '1' } }), {
      textures: { 'hooksFrame1.png': first, hooksFrame2_image: second },
    });
    const add = vi.spyOn(PIXI.Assets, 'add').mockImplementation(/** Stubs alias registration for the in-memory asset fixture. */ () => {});
    const load = spyOnAssetLoad(PIXI.Assets).mockImplementation(/** Resolves either the image or the spritesheet by its alias. */ async (name) =>
      name === 'hooksShip' ? first : animation,
    );
    const otherCanvas = renderHook(useTextureContext, {});
    const resources = renderHook(useTextureContext, { hooksShip: '/ship.png', hooksAnimation: '/animation.json' });
    await act(/** Flushes both resource loads and the subscriber updates. */ async () => {});
    expect(add).toHaveBeenCalledWith({ alias: 'hooksShip', src: '/ship.png' });
    expect(add).toHaveBeenCalledWith({ alias: 'hooksAnimation', src: '/animation.json' });
    expect(load).toHaveBeenCalledTimes(2);
    expect(resources.current.textures).toMatchObject({
      hooksShip: first,
      hooksAnimation: ['hooksFrame1', 'hooksFrame2'],
      hooksFrame1: first,
      hooksFrame2: second,
    });
    expect(resources.current.resources).toMatchObject({ hooksShip: first, hooksAnimation: animation });
    expect(otherCanvas.current).toEqual(resources.current);
  });

  it('reports overlapping display objects matching the collision filter', /** Checks that the implementation reports overlapping display objects matching the collision filter. */ () => {
    const item = new PIXI.Sprite(new PIXI.Texture({ source: new PIXI.TextureSource({ width: 20, height: 20 }) }));
    const enemy = new PIXI.Container();
    const friend = new PIXI.Container();
    const area = { x: 8, y: 8, width: 5, height: 5 };
    const closeItems = [
      { item: enemy, filter: [], className: 'Enemy', area },
      { item: friend, filter: [], className: 'Friend', area },
    ];
    const updateItem = vi.fn();
    const removeItem = vi.fn();
    const onImpact = vi.fn();

    const impacts = renderHook(
      /** Registers the test object with its collision filter and spy. */ () => useImpactDetection(item, undefined, 'player', ['enemy'], true, onImpact),
      undefined,
      /** Provides the nearby objects and registry operations to the probe. */ (probe) => <ImpactContext.Provider value={{ items: closeItems, updateItem, removeItem }}>{probe}</ImpactContext.Provider>,
    );

    expect(updateItem).toHaveBeenCalledWith(expect.objectContaining({ item, className: 'player' }));
    expect(onImpact).toHaveBeenLastCalledWith(['Enemy']);
    impacts.unmount();
    expect(removeItem).toHaveBeenCalledWith(expect.objectContaining({ item, className: 'player' }));
  });

  it('updates and removes points without changing insertion order', /** Checks that the implementation updates and removes points without changing insertion order. */ () => {
    const points = renderHook(usePointsContext, undefined);
    act(/** Adds two points and replaces the first point's coordinates. */ () => {
      points.current.addPoint('a', { x: 1, y: 2 });
      points.current.addPoint('b', { x: 3, y: 4 });
      points.current.addPoint('a', { x: 8, y: 9 });
    });
    expect(points.current.points.map(/** Reads the ordered point coordinates for comparison. */ ({ x, y }) => [x, y])).toEqual([[8, 9], [3, 4]]);
    act(/** Removes the first point by its identifier. */ () => points.current.removePoint('a'));
    expect(points.current.points.map(/** Reads the coordinates after removing the first point. */ ({ x, y }) => [x, y])).toEqual([[3, 4]]);
  });

  it('tracks a single collision record for each display object', /** Checks that the implementation tracks a single collision record for each display object. */ () => {
    const impacts = renderHook(useImpactContext, undefined);
    const item = new PIXI.Container();
    const record = { item, filter: [], className: 'ship', area: { x: 1, y: 2, width: 3, height: 4 } };
    const moved = { ...record, area: { ...record.area, x: 5 } };
    act(/** Registers and replaces the same collision record. */ () => {
      impacts.current.updateItem(record);
      impacts.current.updateItem(moved);
    });
    expect(impacts.current.items).toEqual([moved]);
    act(/** Removes the updated collision record by object identity. */ () => impacts.current.removeItem(record));
    expect(impacts.current.items).toEqual([]);
  });
});

describe('animation and input', /** Groups tests for animation and input. */ () => {
  it('controls playback speed', /** Checks that the implementation controls playback speed. */ () => {
    const speed = renderHook(useSpeedContext, undefined);
    expect(speed.current.speed).toBe(1);
    act(/** Doubles the current playback speed. */ () => speed.current.increase());
    expect(speed.current.speed).toBe(2);
    act(/** Halves the current playback speed. */ () => speed.current.decrease());
    expect(speed.current.speed).toBe(1);
    act(/** Sets a valid explicit playback speed. */ () => speed.current.setSpeed(3));
    expect(speed.current.speed).toBe(3);
    act(/** Attempts to set a negative playback speed. */ () => speed.current.setSpeed(-1));
    expect(speed.current.speed).toBe(3);
    act(/** Sets zero through the explicit speed control. */ () => speed.current.setSpeed(0));
    expect(speed.current.speed).toBe(0);
    act(/** Pauses the canvas playback timeline. */ () => speed.current.pause());
    expect(speed.current.speed).toBe(0);
    act(/** Resumes ordinary playback. */ () => speed.current.play());
    expect(speed.current.speed).toBe(1);
  });

  it('advances from real Pixi ticker updates and pauses at zero speed', /** Checks that the implementation advances from real Pixi ticker updates and pauses at zero speed. */ () => {
    const ticker = PIXI.Ticker.shared;
    const autoStart = ticker.autoStart;
    ticker.stop();
    ticker.autoStart = false;
    const animation = renderHook(useAnimationContext, 2);
    try {
      ticker.lastTime = 0;
      act(/** Sends the first controlled timestamp to the shared ticker. */ () => ticker.update(20));
      expect(animation.current).toMatchObject({ frameId: 1, elapsed: 40, fps: 50, history: [50] });
      animation.update(0);
      act(/** Sends a later timestamp while playback is paused. */ () => ticker.update(40));
      expect(animation.current.frameId).toBe(1);
    } finally {
      animation.unmount();
      ticker.autoStart = autoStart;
    }
  });

  it('loops progress, caps single-run progress and wraps sprite frame indexes', /** Checks that the implementation loops progress, caps single-run progress and wraps sprite frame indexes. */ () => {
    let frameId = 0;
    let elapsed = 0;
    const timeline = renderHook(/** Reads looping and capped timelines alongside the sprite frame. */ ({ playing }: { playing: boolean }) => ({
      looping: useAnimatedProgress(100, true),
      once: useAnimatedProgress(100),
      spriteFrame: useFrameAnimation(1, 4, 20, playing),
    }), { playing: true }, /** Publishes deterministic time values to the animation hooks. */ (probe) => (
      <AnimationContext.Provider value={{ frameId, elapsed, fps: 20, averageFps: 20, minFps: 20, maxFps: 20, history: [] }}>
        {probe}
      </AnimationContext.Provider>
    ));
    expect(timeline.current).toEqual({ looping: 0, once: 0, spriteFrame: 1 });
    frameId++;
    elapsed = 50;
    timeline.update({ playing: true });
    expect(timeline.current).toEqual({ looping: 0.5, once: 0.5, spriteFrame: 2 });
    frameId++;
    elapsed = 100;
    timeline.update({ playing: true });
    expect(timeline.current).toEqual({ looping: 0.5, once: 1, spriteFrame: 0 });
    timeline.update({ playing: false });
    expect(timeline.current.spriteFrame).toBe(1);
  });

  it('runs animated effects on frame boundaries and cleans them up', /** Checks that the implementation runs animated effects on frame boundaries and cleans them up. */ () => {
    let frameId = 0;
    let elapsed = 0;
    const cleanup = vi.fn();
    /** Records an animated effect invocation and supplies the cleanup spy used by the assertions. */
    const effect = vi.fn(() => cleanup);
    const frames = renderHook(/** Runs the animated effect at ten frames per second. */ () => useAnimatedEffect(effect, [], 10), undefined, /** Supplies the controlled frame counter and elapsed time. */ (probe) => (
      <AnimationContext.Provider value={{ frameId, elapsed, fps: 20, averageFps: 20, minFps: 20, maxFps: 20, history: [] }}>
        {probe}
      </AnimationContext.Provider>
    ));
    expect(effect).toHaveBeenCalledTimes(1);
    frameId++;
    elapsed = 50;
    frames.update(undefined);
    expect(effect).toHaveBeenCalledTimes(1);
    frameId++;
    frames.update(undefined);
    expect(effect).toHaveBeenCalledTimes(2);
    expect(cleanup).toHaveBeenCalledTimes(1);
    frames.unmount();
    expect(cleanup).toHaveBeenCalledTimes(2);
  });

  it('filters keys by modifier, releases keys, and resets state on blur', /** Checks that the implementation filters keys by modifier, releases keys, and resets state on blur. */ () => {
    const keyboard = renderHook(/** Registers a plain key and a key requiring Shift. */ () => useKeyboard('a', { key: 'b', shift: true }), undefined);
    expect(keyboard.current).toEqual([false, false]);
    expect(keyEvent('keydown', 'b').defaultPrevented).toBe(false);
    expect(keyEvent('keydown', 'a').defaultPrevented).toBe(true);
    keyEvent('keydown', 'b', { shiftKey: true });
    expect(keyboard.current).toEqual([true, true]);
    keyEvent('keyup', 'a');
    expect(keyboard.current).toEqual([false, true]);
    act(/** Simulates the window losing focus. */ () => {
      window.dispatchEvent(new Event('blur'));
    });
    expect(keyboard.current).toEqual([false, false]);
  });

  it('tracks pointer hover, movement, and selection at retina resolution', /** Checks that the implementation tracks pointer hover, movement, and selection at retina resolution. */ () => {
    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 400;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(70, 20, 200, 200));
    const pointer = renderHook(/** Mounts pointer tracking at retina resolution. */ () => usePointerContext(canvas), undefined);
    const event = { nativeEvent: new MouseEvent('pointerdown', { clientX: 82, clientY: 23 }) } as React.SyntheticEvent<Element, MouseEvent>;
    act(/** Simulates pressing the pointer over the canvas. */ () => pointer.current.pointerStart(event));
    expect(pointer.current.pointerContext).toEqual({ x: 24, y: 6, selected: true, over: true });
    act(/** Simulates releasing the selected pointer. */ () => pointer.current.pointerEnd(event));
    act(/** Simulates the pointer leaving the canvas. */ () => pointer.current.pointerCancel());
    expect(pointer.current.pointerContext).toEqual({ x: 24, y: 6, selected: false, over: false });
  });
});

describe('edge input and fallback contexts', /** Groups tests for edge input and fallback contexts. */ () => {
  it('uses the displayed canvas bounds for mouse movement and selection', /** Checks scaled coordinates, outside presses, and idempotent transitions. */ () => {
    const canvas = document.createElement('canvas');
    canvas.width = 50;
    canvas.height = 30;
    vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(5, 6, 40, 30));
    const pointer = renderHook(/** Mounts pointer tracking for a CSS-scaled canvas. */ () => usePointerContext(canvas), undefined);

    /** Creates a captured pointer event at the given viewport position. */
    const eventAt = (clientX: number, clientY: number) => ({
      nativeEvent: new MouseEvent('pointermove', { clientX, clientY }),
    }) as React.SyntheticEvent<Element, MouseEvent>;
    const event = eventAt(13, 23);

    act(/** Presses just outside the canvas on its right edge. */ () => pointer.current.pointerStart(eventAt(45, 23)));
    expect(pointer.current.pointerContext).toEqual({ x: 0, y: 0, over: false, selected: false });
    act(/** Repeats the press to check that selection is idempotent. */ () => {
      pointer.current.pointerStart(event);
      pointer.current.pointerStart(event);
    });
    expect(pointer.current.pointerContext).toEqual({ x: 10, y: 17, over: true, selected: true });
    const first = pointer.current.pointerContext;
    act(/** Sends an unchanged position to check state identity. */ () => pointer.current.updatePosition(event));
    expect(pointer.current.pointerContext).toBe(first);
    act(/** Repeats release and cancel actions after selection. */ () => {
      pointer.current.pointerEnd(event);
      pointer.current.pointerEnd(event);
      pointer.current.pointerCancel();
      pointer.current.pointerCancel();
    });
    expect(pointer.current.pointerContext).toEqual({ x: 10, y: 17, over: false, selected: false });
  });

  it('tracks a touch from its first point and reads live canvas bounds after scrolling', /** Checks touch selection, retina scaling, bounds, and a release at the origin. */ () => {
    const canvas = document.createElement('canvas');
    canvas.width = 100;
    canvas.height = 60;
    const bounds = vi.spyOn(canvas, 'getBoundingClientRect').mockReturnValue(new DOMRect(110, 90, 50, 30));
    const pointer = renderHook(/** Mounts the pointer hook against an offset canvas. */ () => usePointerContext(canvas), undefined);
    /** Builds a touch event with coordinates and release state for the pointer hook fixture. */
    const touch = (clientX: number, clientY: number, ended = false) => ({
      nativeEvent: {
        touches: ended ? [] : [{ clientX, clientY }],
        changedTouches: [{ clientX, clientY }],
      },
    }) as unknown as React.SyntheticEvent<Element, TouchEvent>;

    act(/** Starts a touch over the offset canvas. */ () => pointer.current.pointerStart(touch(112, 93)));
    expect(pointer.current.pointerContext).toEqual({ x: 4, y: 6, over: true, selected: true });
    bounds.mockReturnValue(new DOMRect(60, 40, 50, 30));
    act(/** Moves the touch after the canvas has moved in the viewport. */ () => pointer.current.updatePosition(touch(65, 46)));
    expect(pointer.current.pointerContext).toEqual({ x: 10, y: 12, over: true, selected: true });
    act(/** Moves the touch beyond the displayed width. */ () => pointer.current.updatePosition(touch(110, 46)));
    expect(pointer.current.pointerContext).toEqual({ x: 10, y: 12, over: false, selected: true });
    act(/** Moves the touch above the canvas. */ () => pointer.current.updatePosition(touch(65, 39)));
    expect(pointer.current.pointerContext.over).toBe(false);
    act(/** Ends at the canvas origin using the changed touch coordinates. */ () => pointer.current.pointerEnd(touch(60, 40, true)));
    expect(pointer.current.pointerContext).toEqual({ x: 0, y: 0, over: true, selected: false });
    const noTouches = { nativeEvent: { touches: [], changedTouches: [] } } as unknown as React.SyntheticEvent<Element, TouchEvent>;
    expect(pointer.current.updatePosition(noTouches)).toBe(false);
  });

  it('honors explicit negative and positive keyboard modifiers', /** Checks that the implementation honors explicit negative and positive keyboard modifiers. */ () => {
    const keyboard = renderHook(/** Tracks a key with positive and negative modifier requirements. */ () => useKeyboard({ key: 'k', alt: false, control: true, shift: false }), undefined);
    expect(keyEvent('keydown', 'k', { ctrlKey: true, altKey: true }).defaultPrevented).toBe(false);
    expect(keyEvent('keydown', 'k', { ctrlKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    expect(keyEvent('keydown', 'k', { ctrlKey: true }).defaultPrevented).toBe(true);
    expect(keyboard.current).toEqual([true]);
    keyEvent('keyup', 'k', { ctrlKey: true });
    expect(keyboard.current).toEqual([false]);
  });

  it('ignores a duplicate resource URL and warns when an alias would be overridden', /** Checks that the implementation ignores a duplicate resource URL and warns when an alias would be overridden. */ async () => {
    const add = vi.spyOn(PIXI.Assets, 'add').mockImplementation(/** Stubs resource registration for the duplicate-alias case. */ () => {});
    const load = spyOnAssetLoad(PIXI.Assets).mockResolvedValue(new PIXI.Texture());
    const warn = vi.spyOn(console, 'warn').mockImplementation(/** Captures the expected duplicate alias warning. */ () => {});
    const image = renderHook(useTextureContext, { hooksDuplicate: '/original.png' });
    image.update({ hooksDuplicate: '/original.png' });
    expect(warn).not.toHaveBeenCalled();
    image.update({ hooksDuplicate: '/different.png' });
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('hooksDuplicate'));
    expect(load).toHaveBeenCalledOnce();
    expect(add).toHaveBeenCalledOnce();
    await act(/** Flushes the pending resolution before test cleanup. */ async () => {});
  });

  it('provides inert speed controls to standalone consumers', /** Checks that the implementation provides inert speed controls to standalone consumers. */ async () => {
    const { SpeedContext } = await import('../src/contexts');
    const speed = renderHook(/** Reads the speed context without wrapping the probe in a provider. */ () => React.useContext(SpeedContext), undefined);
    const controls = speed.current;
    act(/** Invokes the standalone default speed controls. */ () => {
      controls.pause();
      controls.play();
      controls.decrease();
      controls.increase();
      controls.setSpeed(2);
    });
    expect(speed.current.speed).toBe(1);
  });

  it('resumes paused playback at normal speed', /** Checks that the implementation resumes paused playback at normal speed. */ () => {
    const speed = renderHook(useSpeedContext, undefined);
    act(/** Pauses the timeline before testing the increase control. */ () => speed.current.pause());
    expect(speed.current.speed).toBe(0);
    act(/** Increases speed from the paused state. */ () => speed.current.increase());
    expect(speed.current.speed).toBe(1);
  });

  it('applies transform options to a reusable texture matrix', /** Checks that the implementation applies transform options to a reusable texture matrix. */ async () => {
    const { useTransformMatrix } = await import('../src/hooks');
    const matrix = renderHook(
      /** Builds a matrix from controlled translation and scale props. */ ({ x, scale }: { x: number; scale: number }) => useTransformMatrix(x, 12, 0, 0, scale, 2),
      { x: 10, scale: 3 },
    );
    expect(matrix.current.apply(new PIXI.Point(2, 4))).toMatchObject({ x: 16, y: 20 });
    matrix.update({ x: 20, scale: 4 });
    expect(matrix.current.apply(new PIXI.Point(2, 4))).toMatchObject({ x: 28, y: 20 });
  });
});

it('reports a rejected asset and permits another canvas to retry the same alias', /** Checks that the implementation reports a rejected asset and permits another canvas to retry the same alias. */ async () => {
  const error = new Error('Image fetch failed');
  const loaded = new PIXI.Texture();
  vi.spyOn(PIXI.Assets, 'add').mockImplementation(/** Stubs registration so asset retries stay in memory. */ () => {});
  spyOnAssetLoad(PIXI.Assets).mockRejectedValueOnce(error).mockResolvedValueOnce(loaded);
  const report = vi.spyOn(console, 'error').mockImplementation(/** Captures the expected asset loading failure. */ () => {});
  const requested = { hooksRetry: '/retry.png' };
  const failed = renderHook(useTextureContext, requested);
  await act(/** Flushes the first rejected asset request. */ async () => {});
  expect(report).toHaveBeenCalledExactlyOnceWith('Unable to load PixiJS resource hooksRetry.', error);
  expect(failed.current.textures.hooksRetry).toBeUndefined();
  failed.unmount();

  const retried = renderHook(useTextureContext, requested);
  await act(/** Flushes the retried asset request. */ async () => {});
  expect(retried.current.textures.hooksRetry).toBe(loaded);
});

it('does not deliver stale callbacks after a consumer unmounts while its assets load', /** Checks that pending assets suppress callbacks once their consumer unmounts. */ async () => {
  const loaded = new PIXI.Texture();
  /** Completes the pending texture request after the fixture consumer unmounts. */
  let resolve: (texture: InstanceType<typeof PIXI.Texture>) => void = () => {};
  vi.spyOn(PIXI.Assets, 'add').mockImplementation(/** Stubs registration for the delayed asset. */ () => {});
  spyOnAssetLoad(PIXI.Assets).mockReturnValue(new Promise(/** Captures the resolver for the pending asset. */ (done) => {
    resolve = done;
  }));
  const onProgress = vi.fn();
  const onComplete = vi.fn();
  const resources = renderHook(/** Starts the delayed texture load with progress and completion observers. */ () => useTextureContext({ hooksMounted: '/slow.png' }, onProgress, onComplete), undefined);
  resources.unmount();
  await act(/** Resolves the asset after its original consumer has unmounted. */ async () => resolve(loaded));
  expect(onProgress).not.toHaveBeenCalled();
  expect(onComplete).not.toHaveBeenCalled();
  const consumer = renderHook(useTextureContext, {});
  expect(consumer.current.textures.hooksMounted).toBe(loaded);
});
