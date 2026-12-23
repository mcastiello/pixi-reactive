import * as PIXI from 'pixi.js';
import { DependencyList, EffectCallback, useCallback, useContext, useEffect, useEffectEvent, useMemo, useReducer, useRef, useState } from 'react';
import { v4 } from 'uuid';
import {
  AnimationContext,
  ImpactContext,
  ParentContext,
  PropsContext,
  RenderingContext,
  ShapeTextureContext,
  TextureContext
} from '../contexts';
import { isAnimatedSprite, isSprite, PixiSpriteProps } from '../props';
import {
  AnimationAction,
  AnimationActionType,
  AnimationState,
  Area,
  EventListener,
  Events,
  ImpactContextItem,
  Key,
  KeyboardAction,
  KeyboardActionType,
  PropsContextType
} from '../types';

/**
 * Returns a caller-supplied identifier or a generated UUID that stays stable across renders.
 * @param id - Optional nonempty identifier supplied by the caller.
 * @returns The identifier for the mounted instance.
 */
export const useId = (id?: string) => {
  const [generated] = useState(/** Creates the fallback identifier once for the mounted instance. */ () => v4());
  return id || generated;
};

/**
 * Attaches a stable Pixi object to the current parent and destroys it after the React owner unmounts.
 * @param item - Initial Pixi object owned by the hook.
 * @returns The attached object, preserving its identity across renders and parent changes.
 */
export const useElement = <T extends PIXI.Container>(item: T) => {
  const [element] = useState(item);
  useSceneElement(element, true);
  return element;
};

/**
 * Attaches the current element to its React scene parent and manages the element's lifetime.
 * @param element - The native object to attach or replace.
 * @param destroyOnUnmount - Transfers destruction responsibility for this object to the hook.
 * @param onAdded - Optional listener for this element's native added event.
 * @param onRemoved - Optional listener for this element's native removed event.
 */
export const useSceneElement = (
  element: PIXI.Container,
  destroyOnUnmount: boolean,
  onAdded?: EventListener,
  onRemoved?: EventListener,
) => {
  const { parent } = useContext(ParentContext);
  const { update } = useContext(RenderingContext);
  const mounted = useRef(new Set<PIXI.Container>());
  const previousPosition = useRef<{ parent: PIXI.Container; index: number } | undefined>(undefined);

  /** Calls the latest handler when the native object is added. */
  const notifyAdded = useEffectEvent((parent: PIXI.Container) => onAdded?.(parent));
  /** Calls the latest handler when the native object is removed. */
  const notifyRemoved = useEffectEvent((parent: PIXI.Container) => onRemoved?.(parent));

  useEffect(/** Tracks each committed object independently for StrictMode and replacement. */ () => {
    const active = mounted.current;
    active.add(element);

    return /** Releases ownership after effect cleanup. */ () => {
      active.delete(element);
      if (destroyOnUnmount) {
        queueMicrotask(/** Allows React to replay setup for this same element before disposal. */ () => {
          if (!active.has(element) && !element.destroyed) element.destroy();
        });
      }
    };
  }, [element, destroyOnUnmount]);

  useEffect(/** Registers lifecycle listeners before attaching the object to the current Pixi parent. */ () => {
    element.on(Events.Added, notifyAdded);
    element.on(Events.Removed, notifyRemoved);
    const attachedHere = element.parent !== parent;
    if (attachedHere) {
      // Sprites and graphics host reactive children to preserve existing compound scene transforms.
      parent.allowChildren = true;
      const previous = previousPosition.current;
      if (previous?.parent === parent) {
        parent.addChildAt(element, Math.min(previous.index, parent.children.length));
      } else {
        parent.addChild(element);
      }
    }
    previousPosition.current = undefined;
    update();

    return /** Detaches the owned scene link before removing this subscription's handlers. */ () => {
      if (attachedHere && element.parent === parent) {
        previousPosition.current = { parent, index: parent.getChildIndex(element) };
        parent.removeChild(element);
      }
      element.off(Events.Added, notifyAdded);
      element.off(Events.Removed, notifyRemoved);
      update();
    };
  }, [element, parent, update]);
};

/**
 * Converts a renderable's anchor to signed horizontal and vertical offsets in anchor units.
 * @param item - Optional renderable whose anchor is used as the origin.
 * @returns The left and top offsets before scaling to parent dimensions.
 */
export const useRelativePosition = (item?: PIXI.Container & { anchor?: PIXI.PointData }) => {
  const [left, setLeft] = useState(0);
  const [top, setTop] = useState(0);
  const [anchor, setAnchor] = useState<PIXI.PointData>(/** Uses the origin before a real anchor has been read. */ () => new PIXI.Point(0, 0));

  useEffect(/** Reads the current renderable's anchor or uses the origin. */ () => {
    if (item && item.anchor) {
      setAnchor(item.anchor);
    } else {
      setAnchor(new PIXI.Point(0, 0));
    }
  }, [item]);

  useEffect(/** Converts the anchor to offsets relative to the upper-left origin. */ () => {
    setLeft(-anchor.x);
    setTop(-anchor.y);
  }, [anchor.x, anchor.y]);

  return [left, top];
};

/** Applies a keyboard state action. A reset fills the requested number of slots and a key update changes its indexed slot. */
const updateKeyboardPressList = (list: boolean[], action: KeyboardAction): boolean[] => {
  switch (action.type) {
    case KeyboardActionType.Reset:
      return new Array(action.index).fill(action.value);
    case KeyboardActionType.Set:
      list[action.index] = action.value;
      return [...list];
  }
};

/**
 * Tracks configured browser keys and modifier combinations, clearing pressed state when the window loses focus.
 * @param keys - Key strings or objects that also specify modifier requirements.
 * @returns A pressed-state flag for each supplied key in the same order.
 */
export const useKeyboard = (...keys: Key[]) => {
  const [keyList, setKeyList] = useState<Key[]>([]);
  const [keyPressList, updateKeyPressList] = useReducer(updateKeyboardPressList, []);

  /** Clears every tracked key when the key list changes or the window loses focus. */
  const reset = useCallback(() => {
    updateKeyPressList({ type: KeyboardActionType.Reset, index: keyList.length, value: false });
  }, [keyList]);

  useEffect(/** Replaces the tracked key list only when its definitions change. */ () => {
    if (JSON.stringify(keys) !== JSON.stringify(keyList)) {
      setKeyList(keys);
    }
  }, [keys, keyList]);

  useEffect(/** Clears pressed state for a changed key list. */ () => {
    reset();
  }, [keyList, reset]);

  /** Updates matching key slots and suppresses the browser's default action for handled combinations. */
  const onKeyUpdate = useCallback(
    (event: KeyboardEvent, updateValue: boolean) => {
      keyList.forEach(/** Checks one key definition and updates its indexed pressed state. */ (key, index) => {
        if (typeof key === 'string') {
          if (event.key === key) {
            updateKeyPressList({ type: KeyboardActionType.Set, index, value: updateValue });
            event.preventDefault();
          }
        } else {
          const keyValid = event.key === key.key;
          const altValid = key.alt === undefined ? true : key.alt === event.altKey;
          const controlValid = key.control === undefined ? true : key.control === event.ctrlKey;
          const shiftValid = key.shift === undefined ? true : key.shift === event.shiftKey;

          if (keyValid && altValid && controlValid && shiftValid) {
            updateKeyPressList({ type: KeyboardActionType.Set, index, value: updateValue });
            event.preventDefault();
          }
        }
      });
    },
    [keyList]
  );

  /** Marks the tracked key combinations matching the event as pressed. */
  const onKeyDown = useCallback((event: KeyboardEvent) => onKeyUpdate(event, true), [onKeyUpdate]);
  /** Marks the tracked key combinations matching the event as released. */
  const onKeyUp = useCallback((event: KeyboardEvent) => onKeyUpdate(event, false), [onKeyUpdate]);

  useEffect(/** Installs keyboard and window blur handlers. */ () => {
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', reset);

    return /** Removes the keyboard and window handlers when detached. */ () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', reset);
    };
  }, [onKeyDown, onKeyUp, reset]);

  return keyPressList;
};

/**
 * Creates a stable filter instance and attaches it to the current display object's filter chain for the lifetime of the hook.
 * @param createFilter - Factory for the filter instance.
 * @returns The attached filter so callers can update its settings.
 */
export const useFilter = <T extends PIXI.Filter>(createFilter: () => T) => {
  const { parent } = useContext(ParentContext);
  const { update } = useContext(RenderingContext);
  const [element] = useState(createFilter);

  useEffect(/** Adds this filter to the current parent's filter chain. */ () => {
    const filters = parent.filters ?? [];
    if (!filters.includes(element)) {
      parent.filters = [...filters, element];
      update();
    }
    return /** Removes this filter and invalidates the enclosing scene. */ () => {
      if (parent.filters?.includes(element)) {
        parent.filters = parent.filters.filter(/** Preserves all filters owned by other components. */ (filter) => filter !== element);
        update();
      }
    };
  }, [element, parent, update]);

  return element;
};

/**
 * Resolves a concrete texture or looks up an alias in the shared texture context.
 * @param textureValue - A Pixi texture instance or the alias of a loaded image.
 * @returns The most recently resolved texture, or undefined before a texture is available.
 */
export const useLoadedTexture = (textureValue?: string | PIXI.Texture) => {
  const { textures: context } = useContext(TextureContext);
  const [texture, setTexture] = useState<PIXI.Texture | undefined>(
    typeof textureValue === 'string' && context[textureValue] instanceof PIXI.Texture
      ? (context[textureValue] as PIXI.Texture)
      : textureValue instanceof PIXI.Texture
      ? textureValue
      : undefined
  );

  useEffect(/** Publishes a newly resolved texture when an alias or value changes. */ () => {
    if (typeof textureValue === 'string' && context[textureValue] instanceof PIXI.Texture) {
      const loadedTexture = context[textureValue] as PIXI.Texture;

      if (loadedTexture && loadedTexture !== texture) {
        setTexture(loadedTexture);
      }
    } else if (textureValue instanceof PIXI.Texture && textureValue !== texture) {
      setTexture(textureValue);
    }
  }, [texture, context, textureValue]);

  return texture;
};

/**
 * Replaces the sprite texture while preserving its prior scale, then applies explicit dimension overrides.
 * @param sprite - Sprite whose texture will change.
 * @param texture - Resolved texture to assign.
 * @param width - Optional width override in scene units.
 * @param height - Optional height override in scene units.
 */
const applyTexture = (sprite: PIXI.Sprite | PIXI.TilingSprite, texture: PIXI.Texture, width?: number, height?: number): void => {
  const currentScale = sprite.scale.clone();
  sprite.texture = texture;
  sprite.scale.copyFrom(currentScale);
  if (width) {
    sprite.width = width;
  }
  if (height) {
    sprite.height = height;
  }
};

/**
 * Applies the resolved texture and any dimension overrides when the source becomes available, then requests a render.
 * @param sprite - Sprite or tiling sprite to update.
 * @param textureValue - A texture instance or a registered asset alias.
 * @param width - Optional width override in scene units.
 * @param height - Optional height override in scene units.
 */
export const useTexture = (sprite: PIXI.Sprite | PIXI.TilingSprite, textureValue?: string | PIXI.Texture, width?: number, height?: number) => {
  const { update } = useContext(RenderingContext);
  const texture = useLoadedTexture(textureValue);

  useEffect(/** Updates the sprite when a texture or dimension override changes. */ () => {
    if (texture) {
      applyTexture(sprite, texture, width, height);
      update();
    }
  }, [texture, sprite, update, width, height]);
};

/**
 * Resolves frame aliases and updates an animated sprite only when the sequence changes, preserving its frame position on unrelated renders.
 * @param sprite - Animated sprite to populate.
 * @param frames - Frame aliases in playback order or the name of a spritesheet sequence.
 * @returns The resolved frame count, or the sprite's current count while assets load.
 */
export const useFrames = (sprite: PIXI.AnimatedSprite, frames?: string[] | string): number => {
  const { textures: context } = useContext(TextureContext);
  const { update } = useContext(RenderingContext);
  const textures = useMemo(/** Resolves and retains the available textures for the requested sequence. */ () => {
    const names = typeof frames === 'string' ? context[frames] : frames;
    return Array.isArray(names)
      ? names.map(/** Looks up one frame alias in the shared texture cache. */ (name) => context[name]).filter(/** Retains loaded Pixi textures in playback order. */ (texture) => texture instanceof PIXI.Texture)
      : [];
  }, [frames, context]);

  useEffect(/** Assigns a changed sequence and requests a redraw. */ () => {
    // Pixi resets playback when textures are reassigned, so compare the sequence before updating.
    if (textures.length && (textures.length !== sprite.totalFrames ||
      textures.some(/** Checks whether the texture differs from the frame at the same index. */ (texture, index) => texture !== sprite.textures[index]))) {
      sprite.textures = textures;
      update();
    }
  }, [textures, sprite, update]);

  return textures.length || sprite.totalFrames;
};

/**
 * Publishes a texture provided by a nested component to the enclosing sprite or shape.
 * @param texture - Resolved texture to apply, or undefined while it is unavailable.
 */
export const useTextureUpdate = (texture?: PIXI.Texture) => {
  const { parent } = useContext(ParentContext);
  const { update } = useContext(RenderingContext);
  const { setTexture } = useContext(ShapeTextureContext);
  const { updateProperties } = useContext(PropsContext) as PropsContextType<PixiSpriteProps>;

  useEffect(/** Routes the texture to a sprite, animation sequence, or shape. */ () => {
    if (texture) {
      let currentTexture: PIXI.Texture = texture;
      if (isSprite(parent)) {
        if (isAnimatedSprite(parent)) {
          // PixiJS accepts timed frames on assignment but returns plain textures.
          const textures = parent.textures as PIXI.Texture[];
          const emptyIndex = textures.indexOf(PIXI.Texture.EMPTY);
          if (emptyIndex >= 0) {
            parent.textures = [texture];
          } else if (!textures.includes(texture)) {
            parent.textures = [...textures, texture];
          }
          currentTexture = emptyIndex >= 0 ? texture : textures[0];
        }
        updateProperties({ texture: currentTexture });
        update();
      } else {
        setTexture(texture);
      }
    }
  }, [parent, texture, update, setTexture]);
};

/**
 * Converts canvas elapsed time into a looping frame index and resets the timeline when playback stops.
 * @param initialFrame - Frame index used when starting or resetting the animation.
 * @param frameCount - Number of frames in the sequence.
 * @param fps - Playback rate in frames per second.
 * @param playing - Whether to advance on each canvas tick.
 * @returns The current zero-based frame index.
 */
export const useFrameAnimation = (initialFrame: number, frameCount: number, fps: number, playing: boolean): number => {
  const { frameId, elapsed } = useContext(AnimationContext);

  /** Advances and wraps elapsed time for one loop, or restores the initial frame time after a reset. */
  const reducer = useCallback(
    (state: AnimationState, action: AnimationAction): AnimationState => {
      let time, frame;
      const initialTime = initialFrame * (1000 / fps);
      const duration = (1000 / fps) * frameCount;
      if (isNaN(state.time) || isNaN(state.frame)) {
        action.type = AnimationActionType.Reset;
      }
      switch (action.type) {
        case AnimationActionType.Progress:
          time = (state.time + (action.value || 0)) % duration;
          frame = Math.floor((time / 1000) * fps) % frameCount;
          return { time, frame };
        case AnimationActionType.Reset:
          if (state.time !== initialTime) {
            return {
              frame: initialFrame,
              time: initialTime
            };
          } else {
            return state;
          }
        default:
          return state;
      }
    },
    [initialFrame, fps, frameCount]
  );

  const [{ frame }, dispatch] = useReducer(reducer, { time: initialFrame * (1000 / fps), frame: initialFrame });

  useEffect(/** Advances a playing timeline or resets a stopped timeline. */ () => {
    if (playing) {
      dispatch({ type: AnimationActionType.Progress, value: elapsed });
    } else {
      dispatch({ type: AnimationActionType.Reset });
    }
  }, [frameId, elapsed, playing, dispatch]);

  return frame;
};

/** Checks whether the first object is the second object itself or one of its scene-graph descendants. */
const isChildOf = <T extends PIXI.Container>(item1: T, item2: T): boolean => {
  let checkItem = item1;

  while (checkItem) {
    if (checkItem === item2) {
      return true;
    }
    checkItem = checkItem.parent as T;
  }

  return false;
};

/** Tests a point against the collision area's horizontal and vertical boundary rules. */
const isPointIncluded = (x: number, y: number, area: Area): boolean =>
  x >= area.x && x < area.x + area.width && y > area.y && y <= area.y + area.height;

/** Checks whether any corner of the first collision rectangle lies within the second rectangle. */
const isImpactArea = (area1: Area, area2: Area): boolean =>
  isPointIncluded(area1.x, area1.y, area2) ||
  isPointIncluded(area1.x, area1.y + area1.height, area2) ||
  isPointIncluded(area1.x + area1.width, area1.y, area2) ||
  isPointIncluded(area1.x + area1.width, area1.y + area1.height, area2);

/** Checks a class name against the case-insensitive allowlist. An empty list accepts every class. */
const isFilteredClass = (className: string, filter: string[]): boolean =>
  filter.length === 0 || filter.map(/** Normalizes one class name for case-insensitive comparison. */ (name) => name.toLowerCase()).indexOf(className.toLowerCase()) >= 0;

/** Checks whether a candidate passes the target's class filter and corner-overlap test, excluding the target and its descendants. */
const isImpact = <T extends PIXI.Container>(item1: ImpactContextItem<T>, item2: ImpactContextItem<T>): boolean =>
  item1.item !== item2.item &&
  !isChildOf(item1.item, item2.item) &&
  isFilteredClass(item1.className, item2.filter) &&
  isImpactArea(item1.area, item2.area);

/**
 * Registers a display object's world-space impact area and reports matching collisions when the active set changes.
 * @param item - Display object owning the impact area.
 * @param impactArea - Optional dimensions and offset relative to the object's bounds.
 * @param impactClassName - Collision class reported to other objects. Defaults to the object's Pixi label.
 * @param impactFilter - Optional case-insensitive list of classes to detect.
 * @param detectImpacts - Enables registration and collision reporting.
 * @param onImpact - Receives the sorted class names of detected impacts.
 */
export const useImpactDetection = <T extends PIXI.Container>(
  item: T,
  impactArea?: Area,
  impactClassName?: string,
  impactFilter?: string[],
  detectImpacts?: boolean,
  onImpact?: (impacts: string[]) => void
) => {
  const [area, setArea] = useState(impactArea);
  const [filter, setFilter] = useState<string[]>([]);
  const [className, setClassName] = useState('');
  const [impactItem, setImpactItem] = useState<ImpactContextItem<T> | undefined>();
  const { items, updateItem, removeItem } = useContext(ImpactContext);
  const [impactsDetected, setImpactsDetected] = useState<string[]>([]);
  const impacts = useMemo(
    /** Returns a stable sorted list of matching collision classes. */ () => (impactItem ? items.filter(/** Checks whether a registered item collides with this target. */ (item) => isImpact(item, impactItem)) : []).map(/** Extracts the class name reported by a matching item. */ (item) => item.className).sort(),
    [items, impactItem]
  );

  useEffect(/** Recalculates the collision rectangle from world bounds. */ () => {
    if (detectImpacts) {
      const impactRectangle = item.getBounds().rectangle;
      if (impactRectangle.width > 1 && impactRectangle.height > 1) {
        const detectionArea: Area = {
          x: impactRectangle.x + (impactArea ? impactArea.x : 0),
          y: impactRectangle.y + (impactArea ? impactArea.y : 0),
          width: impactArea ? impactArea.width : impactRectangle.width,
          height: impactArea ? impactArea.height : impactRectangle.height
        };

        setArea(detectionArea);
      }
    }
  }, [
    item,
    item.worldTransform.a,
    item.worldTransform.b,
    item.worldTransform.c,
    item.worldTransform.d,
    item.worldTransform.tx,
    item.worldTransform.ty,
    impactArea,
    detectImpacts
  ]);

  useEffect(/** Stores the sorted class filter when its contents change. */ () => {
    const list = (impactFilter || []).sort();

    if (filter.join() !== list.join()) {
      setFilter(list);
    }
  }, [filter, impactFilter]);

  useEffect(/** Selects the explicit impact class or the Pixi label. */ () => {
    setClassName(impactClassName || item.label);
  }, [item.label, impactClassName, setClassName]);

  useEffect(/** Stores changed collision classes before notifying the caller. */ () => {
    if (impacts.join() !== impactsDetected.join()) {
      setImpactsDetected(impacts);
    }
  }, [impacts, impactsDetected]);

  useEffect(/** Builds or clears the record for this display object. */ () => {
    if (area && detectImpacts) {
      setImpactItem({
        item,
        filter,
        className,
        area
      });
    } else {
      setImpactItem(undefined);
    }
  }, [item, area, filter, className, detectImpacts]);

  useEffect(/** Publishes the current collision record to the registry. */ () => {
    if (impactItem) {
      updateItem(impactItem);
    }
    return /** Removes the published collision record during cleanup. */ () => {
      if (impactItem) {
        removeItem(impactItem);
      }
    };
  }, [updateItem, removeItem, impactItem]);

  useEffect(/** Reports detected collisions while the object remains active. */ () => {
    if (onImpact && impactsDetected.length > 0 && detectImpacts) {
      onImpact(impactsDetected);
    }
  }, [onImpact, impactsDetected, detectImpacts]);
};

/** Accumulates the latest animation delta in milliseconds. */
const progressTimer = (currentTime: number, delta: number) => currentTime + delta;
/** Converts elapsed milliseconds to the corresponding whole frame index at a given frame rate. */
const progressFrame = (time: number, frameRate: number) => Math.floor(time / (1000 / frameRate));
/** Converts elapsed milliseconds to a fraction of the configured duration. */
const progressTimeLine = (time: number, duration: number) => time / duration;

/**
 * Runs a React effect at the requested animation rate while observing its additional dependencies.
 * @param effect - Effect callback, optionally returning cleanup.
 * @param dependencies - Values that can also trigger the effect.
 * @param frameRate - Desired effect rate in frames per second.
 */
export const useAnimatedEffect = (effect: EffectCallback, dependencies?: DependencyList, frameRate = 60): void => {
  const { elapsed, frameId } = useContext(AnimationContext);
  const [time, updateTime] = useReducer(progressTimer, 0);
  const [frame, updateFrameId] = useState(0);

  useEffect(/** Accumulates the latest animation delta. */ () => updateTime(elapsed), [elapsed, frameId]);
  useEffect(/** Quantizes the accumulated time at the requested effect rate. */ () => updateFrameId(progressFrame(time, frameRate)), [time, frameRate]);

  useEffect(effect, dependencies ? [...dependencies, frame] : [frame]);
};

/**
 * Tracks normalized elapsed animation time on the canvas ticker.
 * @param duration - Positive timeline duration in milliseconds.
 * @param loop - Wraps progress at each cycle when enabled.
 * @returns Progress from zero through one, wrapping to zero for a looping timeline.
 */
export const useAnimatedProgress = (duration: number, loop = false): number => {
  const { elapsed, frameId } = useContext(AnimationContext);
  const [time, updateTime] = useReducer(progressTimer, 0);
  const [timeLine, updateTimeLine] = useState(0);

  useEffect(/** Accumulates elapsed time for the progress timeline. */ () => updateTime(elapsed), [elapsed, frameId]);
  useEffect(/** Wraps or caps the normalized position at the end of the timeline. */ () => {
    const position = progressTimeLine(time, duration);
    const value = loop ? position % 1 : Math.min(1, position);

    if (value !== timeLine) {
      updateTimeLine(value);
    }
  }, [time, duration, loop, timeLine]);

  return timeLine;
};
