// @vitest-environment jsdom
import React from 'react';
import { gsap } from 'gsap';
import { expect, it, vi } from 'vitest';
import { act, importPixiWithCanvas, render, renderHook } from '../../pixi-reactive/test/render';
import type { TweenEvent as TweenAnimationEvent } from '../src/types';

await importPixiWithCanvas();
const { AnimationContext, PropsContext } = await import('@mcastiello/pixi-reactive');
const { Easing, PixiTween, TweenContext, TweenDirection, TweenEvent, TweenState, useTweenAnimation } = await import('../src');

/** Supplies a canvas frame with deterministic timing to the test element. */
function renderFrame(element: React.ReactElement, frameId: number, elapsed: number) {
  const value = { frameId, elapsed, fps: 0, averageFps: 0, minFps: 0, maxFps: 0, history: [] };
  return <AnimationContext.Provider value={value}>{element}</AnimationContext.Provider>;
}

/** Mounts a numeric tween on a manually controlled canvas clock. */
function renderNumberTween(onEvent?: (event: TweenAnimationEvent) => void) {
  const canvas = { frame: 0, elapsed: 0 };
  const tween = renderHook(
    /** Creates a linear tween whose state can be checked against exact checkpoints. */ () => useTweenAnimation(10, 30, 1000, Easing.Linear, undefined, onEvent),
    null,
    /** Wraps each hook render in the current synthetic canvas frame. */ (element) => renderFrame(element, canvas.frame, canvas.elapsed),
  );
  /** Steps the canvas by the specified milliseconds and flushes the tween's effects. */
  const advance = (elapsed: number) => {
    canvas.frame++;
    canvas.elapsed = elapsed;
    tween.update(null);
  };
  return { tween, advance };
}

it('interpolates numbers, pauses, seeks, and resets', /** Exercises numeric state changes through the public controls. */ () => {
  const onEvent = vi.fn();
  const { tween, advance } = renderNumberTween(onEvent);

  expect(tween.current.state).toBe(10);
  act(/** Starts playback before the first frame advances. */ () => tween.current.controls.play());
  advance(250);
  expect(tween.current.state).toBe(15);
  expect(onEvent).toHaveBeenCalledWith(TweenEvent.AnimationStart);

  act(/** Stops playback at its current position. */ () => tween.current.controls.stop());
  advance(700);
  expect(tween.current.state).toBe(15);
  act(/** Seeks the stopped tween to three quarters of its duration. */ () => tween.current.controls.setTime(750));
  expect(tween.current.state).toBe(25);
  act(/** Resets the stopped tween to its starting value. */ () => tween.current.controls.stop(true));
  expect(tween.current.state).toBe(10);
});

it('reverses playback and completes once when a frame overshoots the start', /** Guards the lower endpoint and one-time completion event. */ () => {
  const onEvent = vi.fn();
  const { tween, advance } = renderNumberTween(onEvent);
  act(/** Positions the tween away from the lower endpoint. */ () => tween.current.controls.setTime(750));
  act(/** Starts forward playback from the seek position. */ () => tween.current.controls.play());
  act(/** Reverses the active timeline before the next canvas frame. */ () => tween.current.controls.reverse());

  advance(250);
  expect(tween.current.state).toBe(20);
  advance(600);
  expect(tween.current.state).toBe(10);
  advance(20);
  expect(tween.current.state).toBe(10);
  expect(onEvent.mock.calls).toEqual([
    [TweenEvent.AnimationStart],
    [TweenEvent.AnimationInvert],
    [TweenEvent.AnimationComplete],
  ]);
});

it('wraps a backwards loop into the duration and reports the boundary', /** Checks the wrapped value and event after crossing the lower endpoint. */ () => {
  const onEvent = vi.fn();
  const { tween, advance } = renderNumberTween(onEvent);
  act(/** Starts mid-timeline so the next frames can cross its lower boundary. */ () => tween.current.controls.setTime(500));
  act(/** Begins continuous playback toward the lower endpoint. */ () => tween.current.controls.loop(TweenDirection.Backward));

  advance(250);
  expect(tween.current.state).toBe(15);
  advance(500);
  expect(tween.current.state).toBe(25);
  expect(onEvent.mock.calls).toEqual([[TweenEvent.AnimationStart], [TweenEvent.AnimationIterate]]);
});

it('changes direction at the start of a backwards alternating tween without an event listener', /** Tracks the numeric state alone to verify the direction change. */ () => {
  const { tween, advance } = renderNumberTween();
  act(/** Seeks to the middle of the timeline before alternating. */ () => tween.current.controls.setTime(500));
  act(/** Begins an alternating tween heading toward the lower endpoint. */ () => tween.current.controls.alternate(TweenDirection.Backward));

  advance(250);
  expect(tween.current.state).toBe(15);
  advance(300);
  const afterTurn = tween.current.state;
  advance(100);
  expect(tween.current.state).toBeCloseTo(afterTurn + 2);
});

it('uses GSAP easing for individual properties and updates the Pixi property context', /** Checks two properties at the midpoint of a nonlinear tween. */ () => {
  const updateProperties = vi.fn();
  render(
    <PropsContext.Provider value={{ properties: { x: 10, y: 0 }, updateProperties }}>
      <PixiTween duration={1000} ease={Easing.PowerOneIn} time={500} x={30} y={40} />
    </PropsContext.Provider>,
  );
  expect(updateProperties).toHaveBeenLastCalledWith({ x: 15, y: 10 });
});

it.each(Object.values(Easing).filter(/** Skips the reverse names generated for a numeric enum. */ (value) => typeof value === 'number'))(
  'supports easing %s',
  /** Checks that each public easing identifier can produce a finite value. */ (ease) => {
    const tween = renderHook(/** Mounts a tween that uses the current easing case. */ () => useTweenAnimation(0, 100, 1000, ease), null);
    act(/** Samples the easing away from either endpoint. */ () => tween.current.controls.setTime(450));
    expect(Number.isFinite(tween.current.state)).toBe(true);
  },
);

it.each([
  [Easing.BackIn, '2.5', 'back.in(2.5)'],
  [Easing.BackOut, '2.5', 'back.out(2.5)'],
  [Easing.BackInOut, '2.5', 'back.inOut(2.5)'],
  [Easing.ElasticIn, '1.3, 0.6', 'elastic.in(1.3, 0.6)'],
  [Easing.ElasticOut, '1.3, 0.6', 'elastic.out(1.3, 0.6)'],
  [Easing.ElasticInOut, '1.3, 0.6', 'elastic.inOut(1.3, 0.6)'],
  [Easing.Steps, '4', 'steps(4)'],
] as const)('uses configured parameters for easing %s', /** Compares the hook's configured curve with GSAP's equivalent. */ (ease, params, gsapEase) => {
  const tween = renderHook(/** Passes the easing and its serialized parameters to the hook. */ () => useTweenAnimation(0, 100, 1000, ease, params), null);
  act(/** Samples both curves at the same nonterminal time. */ () => tween.current.controls.setTime(350));
  expect(tween.current.state).toBeCloseTo(gsap.parseEase(gsapEase)(0.35) * 100);
});

it('exposes usable controls before a TweenContext provider is mounted', /** Checks the default context supports consumers outside PixiTween. */ () => {
  const view = renderHook(/** Reads the fallback context without a provider. */ () => React.useContext(TweenContext), null);
  const { controls } = view.current;
  controls.play();
  controls.loop();
  controls.alternate();
  controls.stop();
  controls.reverse();
  controls.setTime(250);
  expect(view.current.state).toEqual({});
});

it('delivers animation callbacks and publishes the interpolated and reset values to children', /** Follows an actual PixiTween through playback, completion, and reset. */ () => {
  const onAnimationStart = vi.fn();
  const onAnimationComplete = vi.fn();
  const properties = { x: 10 };
  const updateProperties = vi.fn();

  /** Displays the interpolated x property visible to a child of PixiTween. */
  function CurrentPosition() {
    return <span>{React.useContext(TweenContext).state.x}</span>;
  }

  /** Supplies frame timings and playback state for the callback and reset assertions. */
  function scene(frameId: number, elapsed: number, state: TweenState) {
    return renderFrame(
      <PropsContext.Provider value={{ properties, updateProperties }}>
        <PixiTween state={state} x={30} onAnimationStart={onAnimationStart} onAnimationComplete={onAnimationComplete}>
          <CurrentPosition />
        </PixiTween>
      </PropsContext.Provider>,
      frameId,
      elapsed,
    );
  }

  const view = render(scene(0, 0, TweenState.Play));
  expect(onAnimationStart).toHaveBeenCalledOnce();
  view.update(scene(1, 1500, TweenState.Play));
  expect(view.host.textContent).toBe('30');
  expect(onAnimationComplete).toHaveBeenCalledOnce();
  view.update(scene(2, 0, TweenState.Reset));
  expect(view.host.textContent).toBe('10');
  expect(updateProperties).toHaveBeenLastCalledWith({ x: 10 });
});

it.each([
  [TweenState.Loop, 'iterate'],
  [TweenState.Alternate, 'invert'],
] as const)('reports the boundary event for state %s', /** Drives a boundary crossing and checks the corresponding component callback. */ (state, event) => {
  const onAnimationIterate = vi.fn();
  const onAnimationInvert = vi.fn();
  const properties = { x: 0 };
  const updateProperties = vi.fn();
  /** Supplies frames to a tween using the playback mode under test. */
  function scene(frameId: number, elapsed: number) {
    return renderFrame(
      <PropsContext.Provider value={{ properties, updateProperties }}>
        <PixiTween state={state} duration={1000} x={100} onAnimationIterate={onAnimationIterate} onAnimationInvert={onAnimationInvert} />
      </PropsContext.Provider>,
      frameId,
      elapsed,
    );
  }
  const view = render(scene(0, 0));
  view.update(scene(1, 700));
  view.update(scene(2, 400));

  if (event === 'iterate') {
    expect(onAnimationIterate).toHaveBeenCalledOnce();
    expect(onAnimationInvert).not.toHaveBeenCalled();
  } else {
    expect(onAnimationInvert).toHaveBeenCalledOnce();
    expect(onAnimationIterate).not.toHaveBeenCalled();
  }
});
