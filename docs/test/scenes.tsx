import React, { useEffect, useRef, useState } from 'react';
import type { PointerContextType } from '@mcastiello/pixi-reactive';
import { importPixiWithCanvas } from '../../packages/pixi-reactive/test/render';

await importPixiWithCanvas();
const core = await import('../../packages/pixi-reactive/src');

type CanvasProps = React.ComponentProps<typeof core.PixiCanvas>;
type SceneProps = React.PropsWithChildren<Record<string, unknown>>;
const sceneProps = new WeakMap<Element, SceneProps>();
const advanceFrame = new Map<Element, () => void>();
const pointerHandlers = new WeakMap<Element, (pointer: PointerContextType) => void>();

/** Reads the props passed to a mocked Pixi component on its latest render. */
export function getSceneProps<T extends object>(element: Element): T {
  return sceneProps.get(element) as T;
}

/** Advances each scene in the rendered page by one deterministic animation frame. */
export function advanceScenes(root: ParentNode) {
  for (const canvas of root.querySelectorAll('[data-scene="PixiCanvas"]')) {
    advanceFrame.get(canvas)?.();
  }
}

/** Supplies a pointer state to the scene and invokes its interaction callback. */
export function updateScenePointer(canvas: Element, pointer: PointerContextType) {
  pointerHandlers.get(canvas)?.(pointer);
}

/** Creates a DOM stand-in for a Pixi display component while retaining its React children and click handler. */
export function sceneNode(name: string) {
  /** Exposes the current display props without serializing them into HTML attributes. */
  function SceneNode({ children, ...props }: SceneProps) {
    return (
      <div
        data-scene={name}
        onClick={props.onClick as React.MouseEventHandler<HTMLDivElement>}
        ref={/** Records the props for the current stand-in element. */ (element) => { if (element) sceneProps.set(element, props); }}
      >
        {children}
      </div>
    );
  }
  return SceneNode;
}

/** Provides canvas contexts and frame callbacks without starting a GPU renderer in jsdom. */
function Canvas(props: CanvasProps) {
  const { children, onUpdate, onResize, onInteractionUpdate, speed = 1 } = props;
  const host = useRef<HTMLDivElement>(null);
  const [frameId, setFrameId] = useState(0);
  const speedContext = React.useContext(core.SpeedContext);
  const [rate, setRate] = useState(speed);
  const context = {
    ...speedContext,
    speed: rate,
    setSpeed: setRate,
    /** Stops scaled animation time while leaving the scene mounted. */
    pause: () => setRate(0),
    /** Restores the default animation speed. */
    play: () => setRate(1),
    /** Doubles the current animation speed. */
    increase: () => setRate(/** Applies the increase to the latest speed. */ (value) => value * 2),
    /** Halves the current animation speed. */
    decrease: () => setRate(/** Applies the decrease to the latest speed. */ (value) => value / 2),
  };
  const size = { width: 400, height: 300 };
  const rendering = { ...React.useContext(core.RenderingContext), ...size };
  const parent = { ...React.useContext(core.ParentContext), ...size };
  const animation = { ...React.useContext(core.AnimationContext), frameId, elapsed: 16 * rate };
  const [pointer, setPointer] = useState(React.useContext(core.PointerContext));

  useEffect(/** Wires the mounted canvas to the manual frame and pointer drivers. */ () => {
    const element = host.current!;
    sceneProps.set(element, props);
    advanceFrame.set(element, /** Runs the scene callback and advances the animation context. */ () => {
      onUpdate?.();
      setFrameId(/** Increments the renderer frame identifier. */ (value) => value + 1);
    });
    pointerHandlers.set(element, /** Propagates a pointer update through context and the canvas callback. */ (next) => {
      setPointer(next);
      onInteractionUpdate?.(next);
    });
    return /** Removes the manual frame callback after unmount. */ () => { advanceFrame.delete(element); };
  });

  useEffect(/** Reports the fixed test viewport to the example. */ () => {
    onResize?.({ width: 400, height: 300 });
  }, [onResize]);

  return (
    <div data-scene="PixiCanvas" ref={host}>
      <core.RenderingContext.Provider value={rendering}>
        <core.ParentContext.Provider value={parent}>
          <core.SpeedContext.Provider value={context}>
            <core.PointerContext.Provider value={pointer}>
              <core.AnimationContext.Provider value={animation}>{children}</core.AnimationContext.Provider>
            </core.PointerContext.Provider>
          </core.SpeedContext.Provider>
        </core.ParentContext.Provider>
      </core.RenderingContext.Provider>
    </div>
  );
}

const graphics = Object.fromEntries(Object.entries(core).flatMap(/** Replaces display components while preserving enums and hooks. */ ([name, value]) => {
  return typeof value === 'function' && /^[A-Z]/.test(name) ? [[name, sceneNode(name)]] : [];
}));

export const sceneLibrary = { ...core, ...graphics, PixiCanvas: Canvas };
