import { SyntheticEvent, useCallback, useContext, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import {
  SpeedAction,
  SpeedContextType,
  SpeedState,
  SpeedContextAction,
  RenderingContextType,
  AnimationContextType,
  ParentContextType,
  LoadResourceType,
  TextureContextType,
  ShapeTextureType,
  ShapeStyleType,
  LineDefinition,
  FillDefinition,
  PointsState,
  PointActionType,
  PointAction,
  Coords,
  PointsContextType,
  ShapeType,
  ImpactContextType,
  ImpactContextItem,
  ImpactAction,
  ImpactActionType,
  PixiProps,
  PropsContextType
} from '../types';
import { initialSpeedState, ParentContext, AnimationContext } from '../contexts';
import * as PIXI from 'pixi.js';
import { PointerContextAction, PointerContextActionType, PointerContextType } from '../types/PointerContextType';
import { ResourceDataType, TextureDataType } from '../types/TextureContextType';
import { useRelativePosition } from './genericHooks';

const MAX_HISTORY_SIZE = 120;

/**
 * Creates the animation speed state and playback controls for one canvas.
 * @returns The current speed multiplier and the actions that update it.
 */
export const useSpeedContext = (initialSpeed = initialSpeedState.speed): SpeedContextType => {
  /** Applies speed controls. Zero represents a paused timeline and playing restores a multiplier of one. */
  const reducer = useCallback((state: SpeedState, action: SpeedAction): SpeedState => {
    switch (action.type) {
      case SpeedContextAction.Increase:
        return { speed: state.speed > 0 ? state.speed * 2 : 1 };
      case SpeedContextAction.Decrease:
        return { speed: state.speed / 2 };
      case SpeedContextAction.Pause:
        return { speed: 0 };
      case SpeedContextAction.Play:
        return { speed: 1 };
      case SpeedContextAction.Set:
        return action.value !== undefined && Number.isFinite(action.value) && action.value >= 0 && action.value !== state.speed
          ? { speed: action.value }
          : state;
      default:
        return state;
    }
  }, []);

  const [state, dispatch] = useReducer(reducer, {
    speed: Number.isFinite(initialSpeed) && initialSpeed >= 0 ? initialSpeed : initialSpeedState.speed,
  });

  /** Doubles the current playback multiplier or resumes paused playback at normal speed. */
  const increase = useCallback(() => dispatch({ type: SpeedContextAction.Increase }), [dispatch]);
  /** Halves the current playback multiplier. */
  const decrease = useCallback(() => dispatch({ type: SpeedContextAction.Decrease }), [dispatch]);
  /** Resumes animation at the normal playback rate. */
  const play = useCallback(() => dispatch({ type: SpeedContextAction.Play }), [dispatch]);
  /** Sets playback speed to zero. */
  const pause = useCallback(() => dispatch({ type: SpeedContextAction.Pause }), [dispatch]);
  /** Sets a finite, nonnegative playback multiplier. */
  const setSpeed = useCallback((value: number) => dispatch({ type: SpeedContextAction.Set, value }), [dispatch]);

  return { ...state, increase, decrease, play, pause, setSpeed };
};

/**
 * Subscribes to the shared Pixi ticker and tracks elapsed animation time with a rolling FPS history.
 * @param speed - Playback multiplier. Zero pauses frame and FPS updates.
 * @returns The current frame, scaled elapsed time, and FPS statistics.
 */
export const useAnimationContext = (speed: number): AnimationContextType => {
  const initialState = useContext(AnimationContext);
  /** Advances one frame with the current ticker delta and refreshes the rolling FPS statistics. */
  const reducer = useCallback(
    (state: AnimationContextType) => {
      const { frameId, history } = state;

      if (speed > 0) {
        const latestFps = Math.round(PIXI.Ticker.shared.FPS);
        const fpsHistory = [latestFps, ...history.slice(0, MAX_HISTORY_SIZE - 1)];

        return {
          frameId: frameId + 1,
          elapsed: PIXI.Ticker.shared.deltaMS * speed,
          fps: latestFps,
          history: fpsHistory,
          averageFps: Math.round(fpsHistory.reduce(/** Sums FPS samples for the average. */ (a, b) => a + b, 0) / fpsHistory.length),
          minFps: Math.min(...fpsHistory),
          maxFps: Math.max(...fpsHistory)
        };
      } else {
        return state;
      }
    },
    [speed]
  );
  const [context, dispatch] = useReducer(reducer, initialState);

  useEffect(/** Attaches the animation reducer to the shared ticker. */ () => {
    PIXI.Ticker.shared.add(dispatch);

    return /** Removes the ticker subscription when the hook unmounts. */ () => {
      PIXI.Ticker.shared.remove(dispatch);
    };
  }, [dispatch]);

  return context;
};

/**
 * Owns asynchronous WebGL renderer initialization and renders the Pixi stage when its size or content changes.
 * @param canvas - Canvas element owned by React, or null until it mounts.
 * @param frameId - Animation frame identifier used to schedule pending drawing work.
 * @param background - Optional RGB background color. An omitted color keeps the canvas transparent.
 * @param paused - Whether to paint invalidated frames independently of the animation clock.
 * @returns The stage, render dimensions, texture generator, and invalidation callback.
 */
export const useRenderingContext = (
  canvas: HTMLCanvasElement | null,
  frameId: number,
  background?: number,
  paused = false,
): RenderingContextType => {
  const [stage] = useState(/** Creates the stage shared by all descendants of this canvas. */ () => new PIXI.Container());
  const [renderer, setRenderer] = useState<PIXI.WebGLRenderer>();
  const [state, setState] = useState({ width: 0, height: 0, renderId: 0 });
  const dirty = useRef(true);
  const pending = useRef(Promise.resolve());
  const readyRenderer = useRef<PIXI.WebGLRenderer | undefined>(undefined);

  /** Marks the stage dirty so the next renderer pass redraws it. */
  const update = useCallback(() => {
    dirty.current = true;
  }, []);

  useEffect(/** Owns one initialization attempt for the current canvas element. */ () => {
    if (!canvas) return;

    let cancelled = false;
    let active: PIXI.WebGLRenderer | undefined;

    // Wait for disposal of any previous renderer before reusing a canvas in StrictMode.
    pending.current = pending.current.then(/** Initializes the renderer after any previous attempt has settled. */ async () => {
      if (cancelled) return;

      const next = new PIXI.WebGLRenderer();
      try {
        await next.init({
          canvas,
          width: canvas.width,
          height: canvas.height,
          antialias: true,
          backgroundAlpha: 0,
        });
      } catch (error) {
        next.destroy();
        if (!cancelled) console.error('Unable to initialize the PixiJS renderer.', error);
        return;
      }

      if (cancelled) {
        next.destroy();
        return;
      }

      active = next;
      readyRenderer.current = next;
      dirty.current = true;
      setRenderer(next);
    });

    return /** Cancels pending work and destroys an active renderer. */ () => {
      cancelled = true;
      if (active) {
        readyRenderer.current = undefined;
        active.destroy();
      }
    };
  }, [canvas]);

  useEffect(/** Applies the requested background to the ready renderer. */ () => {
    if (!renderer || readyRenderer.current !== renderer) return;

    renderer.background.color = background ?? 0;
    renderer.background.alpha = background === undefined ? 0 : 1;
    update();
  }, [renderer, background, update]);

  /** Resizes the backing buffer and draws when the stage is dirty. */
  const draw = useCallback(() => {
    if (!canvas || !renderer || readyRenderer.current !== renderer) return;

    const { width, height } = canvas;
    if (renderer.screen.width !== width || renderer.screen.height !== height) {
      renderer.resize(width, height);
      dirty.current = true;
    }
    if (dirty.current) {
      dirty.current = false;
      renderer.render(stage);
      setState(/** Publishes the dimensions and advances the successful render counter. */ (previous) => ({ width, height, renderId: previous.renderId + 1 }));
    }
  }, [canvas, renderer, stage]);

  useEffect(/** Paints after a changed animation frame, renderer, or background. */ () => {
    draw();
  }, [draw, frameId, background]);

  useEffect(/** Checks for redraws while the animation clock is paused. */ () => {
    if (!paused) return;

    // The animation frame ID stops changing while paused. The shared ticker still
    // lets the renderer coalesce explicit updates and resize work into a single draw.
    PIXI.Ticker.shared.add(draw);
    return /** Removes the idle redraw subscriber when playback resumes or the canvas unmounts. */ () => {
      PIXI.Ticker.shared.remove(draw);
    };
  }, [paused, draw]);

  /** Renders a container into a texture of the requested width and height once a renderer is ready. */
  const getTexture = useCallback(
    (container: PIXI.Container, width: number, height: number): PIXI.RenderTexture | undefined => {
      if (!renderer || readyRenderer.current !== renderer) return;

      return renderer.textureGenerator.generateTexture({
        target: container,
        frame: new PIXI.Rectangle(0, 0, width, height),
        resolution: 1,
      });
    },
    [renderer]
  );

  return { update, stage, ...state, getTexture };
};

/**
 * Publishes the current display object's world transform, inherited dimensions, and anchor-adjusted offsets to its children.
 * @param parent - Display object that provides the child coordinate system.
 * @returns Context containing the parent object and its current placement.
 */
export const useParentContext = <T extends PIXI.Container>(parent: T): ParentContextType<T> => {
  const parentContext = useContext(ParentContext);
  const [x, setX] = useState(0);
  const [y, setY] = useState(0);
  const [width, setWidth] = useState(parentContext.width);
  const [height, setHeight] = useState(parentContext.height);
  const [left, top] = useRelativePosition((parent as unknown) as PIXI.Sprite | undefined);
  const [transform, setTransform] = useState<number[] | undefined>();

  useEffect(/** Uses the parent's measured bounds or the inherited scene dimensions. */ () => {
    if (parent) {
      if (parent.width) {
        setWidth(parent.width);
      } else {
        setWidth(parentContext.width);
      }
      if (parent.height) {
        setHeight(parent.height);
      } else {
        setHeight(parentContext.height);
      }
    }
  }, [parent, parent.width, parent.height, parentContext.width, parentContext.height]);

  useEffect(/** Copies the parent's current world transform into the context. */ () => {
    setX(parent.worldTransform.tx);
    setY(parent.worldTransform.ty);
    setTransform([
      parent.worldTransform.a,
      parent.worldTransform.b,
      parent.worldTransform.c,
      parent.worldTransform.d,
      parent.worldTransform.tx,
      parent.worldTransform.ty
    ]);
  }, [
    parent.worldTransform.a,
    parent.worldTransform.b,
    parent.worldTransform.c,
    parent.worldTransform.d,
    parent.worldTransform.tx,
    parent.worldTransform.ty
  ]);

  return {
    parent,
    x,
    y,
    width,
    height,
    transform,
    left: left * width,
    top: top * height
  };
};

/** Removes a trailing file extension or loader image suffix from an asset alias. */
const cleanName = (name: string) => name.replace(/(?:(\.\w+?$)|(_image$))/, '');

const assetsByName = new Map<string, { src: string; promise: Promise<unknown> }>();
let loadedResources: TextureContextType = { textures: {}, resources: {} };
const assetSubscriptions = new Set<() => void>();
/** Returns the shared texture and resource snapshot used by React subscribers. */
const getAssetsSnapshot = () => loadedResources;

/** Registers a listener for changes to the shared asset snapshot and returns its unsubscribe callback. */
function subscribeToAssets(onChange: () => void) {
  assetSubscriptions.add(onChange);
  return /** Removes the listener from the shared asset store. */ () => {
    assetSubscriptions.delete(onChange);
  };
}

/**
 * Deduplicates a Pixi asset request by alias, caches image or spritesheet frames, and notifies active canvases when the snapshot changes.
 * @param name - Shared asset alias.
 * @param src - Asset URL to associate with the alias.
 * @returns The pending or completed asset load.
 */
function loadAsset(name: string, src: string) {
  const existing = assetsByName.get(name);
  if (existing) {
    if (src !== existing.src) {
      console.warn(`Cannot override resource ${name} from ${existing.src} with ${src}. Use a unique name.`);
    }
    return existing.promise;
  }

  PIXI.Assets.add({ alias: name, src });
  const promise = PIXI.Assets.load<unknown>(name).then(/** Indexes a resolved image, spritesheet, or other asset by its alias. */ (asset) => {
    const key = cleanName(name);
    const textures: TextureDataType = {};
    if (asset instanceof PIXI.Texture) {
      textures[key] = asset;
    } else if (asset instanceof PIXI.Spritesheet) {
      const frames = Object.entries(asset.textures).map(/** Registers each spritesheet frame and returns its normalized alias. */ ([frameName, frameTexture]) => {
        const alias = cleanName(frameName);
        textures[alias] = frameTexture;
        return alias;
      });
      textures[key] = frames;
    }
    loadedResources = {
      textures: { ...loadedResources.textures, ...textures },
      resources: { ...loadedResources.resources, [key]: asset },
    };
    assetSubscriptions.forEach(/** Publishes the new asset snapshot to a subscriber. */ (onChange) => onChange());
    return asset;
  }).catch(/** Releases the failed request so the alias can be retried. */ (error: unknown) => {
    assetsByName.delete(name);
    throw error;
  });
  assetsByName.set(name, { src, promise });
  return promise;
}

/**
 * Loads the canvas's configured assets and subscribes the scene to the shared texture and resource cache.
 * @param resources - Map from asset aliases to URLs.
 * @param onProgress - Optional callback reporting the current batch's percentage of settled requests.
 * @param onComplete - Optional callback receiving the shared resource map after the batch settles.
 * @returns The live snapshot of available textures and resources.
 */
export const useTextureContext = (
  resources: LoadResourceType,
  onProgress?: (progress: number) => void,
  onComplete?: (resources: ResourceDataType) => void,
) => {
  const context = useSyncExternalStore(subscribeToAssets, getAssetsSnapshot, getAssetsSnapshot);
  /** Calls the latest progress handler with a percentage from zero to one hundred. */
  const reportProgress = useEffectEvent((progress: number) => onProgress?.(progress));
  /** Calls the latest completion handler with the loaded resource map. */
  const reportComplete = useEffectEvent((assets: ResourceDataType) => onComplete?.(assets));
  // Key the effect by aliases and URLs so an equivalent resource object keeps the current batch.
  const entries = JSON.stringify(Object.entries(resources));

  useEffect(/** Starts the batch associated with the current resource map. */ () => {
    const assets: [string, string][] = JSON.parse(entries);
    if (!assets.length) return;

    let active = true;
    let finished = 0;
    const pending = assets.map(/** Starts or joins a load for one entry in the batch. */ ([name, src]) => loadAsset(name, src)
      .catch(/** Reports the failed resource to the active consumer. */ (error: unknown) => {
        if (active) console.error(`Unable to load PixiJS resource ${name}.`, error);
      })
      .finally(/** Counts each settled request toward the batch's progress. */ () => {
        if (active) {
          finished++;
          reportProgress((finished / assets.length) * 100);
        }
      }));

    void Promise.all(pending).then(/** Reports the completed batch to the still-mounted consumer. */ () => {
      if (active) reportComplete(loadedResources.resources);
    });

    return /** Stops delivering callbacks after this batch becomes inactive. */ () => {
      active = false;
    };
  }, [entries]);

  return context;
};

/** Identifies native events that carry a list of touches. */
const isTouchEvent = (event: Event): event is TouchEvent => {
  return !!(event as TouchEvent)?.touches;
};
/** Identifies native events handled by the mouse and pointer coordinate path. */
const isMouseEvent = (event: Event): event is MouseEvent => {
  return !isTouchEvent(event);
};

/**
 * Tracks pointer selection, hover, and the most recent canvas-relative position.
 * @param retina - Whether to scale stored pointer coordinates to match a doubled canvas resolution.
 * @param width - Canvas width used to test touch bounds.
 * @param height - Canvas height used to test touch bounds.
 * @returns Pointer state and handlers for the canvas capture events.
 */
export const usePointerContext = (retina: boolean, width: number, height: number) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  /** Applies canvas pointer actions and reuses the current state when the action has no visible effect. */
  const reducer = useCallback((state: PointerContextType, action: PointerContextAction): PointerContextType => {
    switch (action.type) {
      case PointerContextActionType.StartOver:
        if (!state.over) {
          return { ...state, over: true };
        } else {
          return state;
        }
      case PointerContextActionType.EndOver:
        if (state.over) {
          return { ...state, over: false };
        } else {
          return state;
        }
      case PointerContextActionType.StartInteraction:
        if (!state.selected) {
          return { ...state, selected: true };
        } else {
          return state;
        }
      case PointerContextActionType.EndInteraction:
        if (state.selected) {
          return { ...state, selected: false };
        } else {
          return state;
        }
      case PointerContextActionType.UpdatePosition:
        if (state.over && action.x && action.y && (action.x !== state.x || action.y !== state.y)) {
          return { ...state, x: action.x, y: action.y, over: true };
        } else {
          return state;
        }
    }
  }, []);
  const [pointerContext, update] = useReducer(reducer, { x: 0, y: 0, over: false, selected: false });
  /** Scales a canvas-relative position for retina mode before dispatching it to the pointer state. */
  const triggerUpdatePosition = useCallback(
    (x: number, y: number) => {
      const multiplier = retina ? 2 : 1;
      update({ type: PointerContextActionType.UpdatePosition, x: x * multiplier, y: y * multiplier });
    },
    [retina]
  );
  /** Translates an event relative to its immediate target into coordinates relative to the canvas handler. */
  const updateMousePosition = useCallback(
    (event: MouseEvent) => {
      let offsetX = 0;
      let offsetY = 0;
      const { offsetX: x, offsetY: y, target, currentTarget } = event;
      if (target && currentTarget && target !== currentTarget) {
        const source = (target as HTMLElement).getBoundingClientRect();
        const container = (currentTarget as HTMLElement).getBoundingClientRect();

        offsetX = source.x - container.x;
        offsetY = source.y - container.y;
      }

      triggerUpdatePosition(x + offsetX, y + offsetY);

      return {
        x: x + offsetX,
        y: y + offsetY
      };
    },
    [triggerUpdatePosition]
  );
  /** Tracks the first live or changed touch, updates whether it is within the canvas bounds, and returns its canvas-relative coordinates. */
  const updateTouchPosition = useCallback(
    (event: TouchEvent) => {
      const touch = event.touches.length > 0 ? event.touches[0] : event.changedTouches[0];
      if (touch) {
        const { clientX, clientY } = touch;
        const x = clientX - offset.x;
        const y = clientY - offset.y;

        if (x >= 0 && x < width && y >= 0 && y < height) {
          update({ type: PointerContextActionType.StartOver });
          triggerUpdatePosition(x, y);
        } else {
          update({ type: PointerContextActionType.EndOver });
        }

        return { x, y };
      }
      return null;
    },
    [offset, width, height, triggerUpdatePosition]
  );
  /** Routes the native event to the touch or mouse coordinate handler. */
  const updatePosition = useCallback(
    (event: SyntheticEvent) => {
      if (isTouchEvent(event.nativeEvent)) {
        return updateTouchPosition(event.nativeEvent);
      } else if (isMouseEvent(event.nativeEvent)) {
        return updateMousePosition(event.nativeEvent);
      }
      return null;
    },
    [updateMousePosition, updateTouchPosition]
  );
  /** Records the target origin, updates the position, and marks the pointer as selected. */
  const pointerStart = useCallback(
    (event: SyntheticEvent) => {
      const { x, y } = (event.nativeEvent.target as HTMLCanvasElement).getBoundingClientRect();
      setOffset({ x, y });
      updatePosition(event);

      update({ type: PointerContextActionType.StartInteraction });
    },
    [updatePosition]
  );
  /** Records the final pointer position and clears selection. */
  const pointerEnd = useCallback(
    (event: SyntheticEvent) => {
      updatePosition(event);

      update({ type: PointerContextActionType.EndInteraction });
    },
    [updatePosition]
  );

  /** Marks the pointer as being over the canvas. */
  const pointerOver = useCallback(() => update({ type: PointerContextActionType.StartOver }), []);
  /** Clears the pointer's canvas hover state. */
  const pointerCancel = useCallback(() => update({ type: PointerContextActionType.EndOver }), []);

  return { pointerContext, updatePosition, pointerStart, pointerOver, pointerEnd, pointerCancel };
};

/** Tracks the optional shape texture and exposes its matrix only while a texture is present. */
export const useShapeTextureContext = (): ShapeTextureType => {
  const [matrix, setMatrix] = useState<PIXI.Matrix | undefined>();
  const [texture, setTexture] = useState<PIXI.Texture | undefined>();

  return {
    texture,
    matrix: texture ? matrix : undefined,
    setMatrix,
    setTexture
  };
};

/** Creates the fill, stroke, and hole state for one shape so its children can provide these definitions. */
export const useShapeStyleContext = (): ShapeStyleType => {
  const [line, setLineStyle] = useState<LineDefinition | undefined>();
  const [fill, setFillStyle] = useState<FillDefinition | undefined>();
  const [holes, setHoles] = useState<ShapeType[] | undefined>();

  return { line, fill, holes, setLineStyle, setFillStyle, setHoles };
};

/** Tracks point coordinates by identifier in stable insertion order for paths and polygons. */
export const usePointsContext = (): PointsContextType => {
  /** Updates a point in place by identifier while retaining its order, or removes it from the index and sequence. */
  const reducer = useCallback((state: PointsState, action: PointActionType): PointsState => {
    switch (action.type) {
      case PointAction.Remove:
        state.pointMap.delete(action.id);
        return {
          pointMap: state.pointMap,
          points: state.points.filter(/** Retains the other point IDs in their existing order. */ (pointId) => pointId !== action.id)
        };
      case PointAction.Add:
        if (action.point) {
          state.pointMap.set(action.id, action.point);
          if (state.points.indexOf(action.id) < 0) {
            return {
              points: [...state.points, action.id],
              pointMap: state.pointMap
            };
          } else {
            return {
              points: [...state.points],
              pointMap: state.pointMap
            };
          }
        } else {
          return state;
        }
    }
  }, []);
  const [state, dispatch] = useReducer(reducer, {
    points: [],
    pointMap: new Map()
  });

  const points = useMemo(/** Builds Pixi points from the registry in declaration order. */ () => {
    const values: PIXI.Point[] = [];
    state.points.forEach(/** Converts the current coordinate for one registered point. */ (pointId) => {
      const point = state.pointMap.get(pointId);
      if (point) {
        values.push(new PIXI.Point(point.x, point.y));
      }
    });

    return values;
  }, [state]);
  /** Registers coordinates for a point or updates the coordinates at its existing position. */
  const addPoint = useCallback((id: string, point: Coords) => dispatch({ type: PointAction.Add, id, point }), []);
  /** Removes a point by its identifier. */
  const removePoint = useCallback((id: string) => dispatch({ type: PointAction.Remove, id }), []);

  return { points, addPoint, removePoint };
};

/** Replaces or removes registered collision areas by display-object identity. */
const impactReducer = <T extends PIXI.Container>(state: ImpactContextItem<T>[], action: ImpactActionType<T>): ImpactContextItem<T>[] => {
  switch (action.type) {
    case ImpactAction.Update:
      return [...state.filter(/** Removes an older entry for the same display object before replacement. */ (impact) => impact.item !== action.item.item), action.item];
    case ImpactAction.Remove:
      return [...state.filter(/** Keeps entries belonging to the other display objects. */ (impact) => impact.item !== action.item.item)];
  }
};

/** Creates the canvas-wide registry of display objects taking part in collision detection. */
export const useImpactContext = <T extends PIXI.Container>(): ImpactContextType<T> => {
  const [items, dispatch] = useReducer(impactReducer, []);

  /** Registers or replaces a display object's collision data. */
  const updateItem = useCallback((item: ImpactContextItem<T>) => dispatch({ type: ImpactAction.Update, item }), []);
  /** Removes a display object's collision data from the canvas registry. */
  const removeItem = useCallback((item: ImpactContextItem<T>) => dispatch({ type: ImpactAction.Remove, item }), []);

  return { items: items as ImpactContextItem<T>[], updateItem, removeItem };
};

/**
 * Combines declarative props with partial updates from nested components, giving programmatic values priority for the keys they update.
 * @param props - Declarative values supplied by the owning component.
 * @returns The merged properties and a callback for publishing partial overrides.
 */
export const usePropsContext = <T extends PixiProps>(props: T): PropsContextType<T> => {
  const [properties, updateProperties] = useReducer(
    /** Merges partial updates over the existing programmatic overrides. */ (previousState: Partial<T>, newState: Partial<T>) => ({ ...previousState, ...newState }),
    {}
  );

  return { properties: { ...props, ...properties } as T, updateProperties };
};
