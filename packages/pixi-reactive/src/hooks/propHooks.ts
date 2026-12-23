import * as PIXI from 'pixi.js';
import { useContext, useEffect, useRef, useState } from 'react';
import { ParentContext, RenderingContext } from '../contexts';
import {
  AllFilterProps,
  FilterProps,
  FilterPropsMap,
  GraphicsProps,
  GraphicsPropsMap,
  GraphicsPropsType,
  SpriteProps,
  SpritePropsMap,
  SpritePropsType,
  TilingSpriteProps,
  TilingSpritePropsMap,
  TilingSpritePropsType
} from '../props';
import { BlendModes, BlendModesMap, Events, GenericEventType, GenericProps, GenericPropsMap, GenericType, PropValue, Area } from '../types';
import { PixiPropsValue } from '../types/PropsContextType';

/** Copies enumerable own values from a prop object into a map keyed by prop name. */
const propsToMap = <S extends { [K in string]?: PixiPropsValue }>(props: S) => {
  const map = new Map<string, PixiPropsValue>();

  Object.keys(props).forEach(/** Copies one own prop and its current value. */ (key: string) => {
    map.set(key, props[key] as PixiPropsValue);
  });

  return map;
};

/** Updates the tracked keys in place and returns only the changed values. A removed prop is represented by undefined. */
const getMapUpdate = <S extends { [K in string]?: PixiPropsValue }>(state: Map<string, PixiPropsValue>, props: S) => {
  const propMap = propsToMap(props);
  const updatedMap = new Map<string, PixiPropsValue>();

  state.forEach(/** Records a changed key and refreshes the tracked value. */ (value, key) => {
    const newValue = propMap.get(key) as PixiPropsValue;
    if (value !== newValue) {
      state.set(key, newValue);
      updatedMap.set(key, newValue);
    }
  });

  return updatedMap;
};

/** Applies changed transforms, visibility, interaction settings, and clipping rectangles to a Pixi display object. */
const updateGenericProps = <T extends PIXI.Container>(item: T, updatedProperties?: GenericPropsMap) => {
  updatedProperties?.forEach(/** Routes each generic property to its Pixi value or transform component. */ (value, key) => {
    if (value === undefined && key !== GenericProps.FilterArea && key !== GenericProps.HitArea) return;

    let rectangle;
    switch (key) {
      case GenericProps.Alpha:
        item.alpha = value as number;
        break;
      case GenericProps.Angle:
        item.angle = value as number;
        break;
      case GenericProps.ButtonMode:
        if (value) item.cursor = 'pointer';
        else if (item.cursor === 'pointer') item.cursor = 'default';
        break;
      case GenericProps.Cursor:
        if (typeof value === 'string') {
          item.cursor = value as string;
        }
        break;
      case GenericProps.Height:
        if (typeof value === 'number') item.height = value;
        break;
      case GenericProps.Interactive:
        item.eventMode = value ? 'static' : 'passive';
        break;
      case GenericProps.Name:
        item.label = value as string;
        break;
      case GenericProps.PivotX:
        item.pivot.x = value as number;
        break;
      case GenericProps.PivotY:
        item.pivot.y = value as number;
        break;
      case GenericProps.Rotation:
        item.rotation = value as number;
        break;
      case GenericProps.ScaleX:
        item.scale.x = value as number;
        break;
      case GenericProps.ScaleY:
        item.scale.y = value as number;
        break;
      case GenericProps.SkewX:
        item.skew.x = value as number;
        break;
      case GenericProps.SkewY:
        item.skew.y = value as number;
        break;
      case GenericProps.SortableChildren:
        item.sortableChildren = value as boolean;
        break;
      case GenericProps.Visible:
        item.visible = value as boolean;
        break;
      case GenericProps.Width:
        if (typeof value === 'number') item.width = value;
        break;
      case GenericProps.X:
        item.x = value as number;
        break;
      case GenericProps.Y:
        item.y = value as number;
        break;
      case GenericProps.ZIndex:
        item.zIndex = value as number;
        break;
      case GenericProps.FilterArea:
        if (value) {
          rectangle = value as Area;
          item.filterArea = new PIXI.Rectangle(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
        } else {
          item.filterArea = undefined;
        }
        break;
      case GenericProps.HitArea:
        if (value) {
          rectangle = value as Area;
          item.hitArea = new PIXI.Rectangle(rectangle.x, rectangle.y, rectangle.width, rectangle.height);
        } else {
          item.hitArea = null;
        }
        break;
    }
  });
};

/** Applies changed anchor coordinates and pixel rounding to a sprite-like renderable. */
const updateSpriteProps = <T extends PIXI.Container & { anchor: PIXI.PointData; roundPixels: boolean }>(item: T, updatedProperties?: SpritePropsMap) => {
  updatedProperties?.forEach(/** Routes sprite properties to the anchor or pixel rounding setting. */ (value, key) => {
    switch (key) {
      case SpriteProps.AnchorX:
        if (value) {
          item.anchor.x = value as number;
        }
        break;
      case SpriteProps.AnchorY:
        if (value) {
          item.anchor.y = value as number;
        }
        break;
      case SpriteProps.RoundPixels:
        item.roundPixels = value as boolean;
        break;
    }
  });
};

/** Applies color tint and resolves the public blend-mode enum to its Pixi value. */
const updateGraphicsProps = <T extends PIXI.Container>(item: T, updatedProperties?: GraphicsPropsMap) => {
  updatedProperties?.forEach(/** Maps one graphics property to tint or blend mode. */ (value, key) => {
    switch (key) {
      case GraphicsProps.BlendMode:
        item.blendMode = BlendModesMap.get(value as BlendModes) ?? 'normal';
        break;
      case GraphicsProps.Tint:
        item.tint = value as number;
        break;
    }
  });
};

/** Applies tile scale and wraps tile offsets against the texture dimensions. */
const updateTilingSpriteProps = <T extends PIXI.TilingSprite>(item: T, updatedProperties?: TilingSpritePropsMap) => {
  updatedProperties?.forEach(/** Applies one tile position, scale, or sampling option. */ (value, key) => {
    switch (key) {
      case TilingSpriteProps.ClampMargin:
        item.clampMargin = value as number;
        break;
      case TilingSpriteProps.TileScaleX:
        item.tileScale.x = value as number;
        break;
      case TilingSpriteProps.TileScaleY:
        item.tileScale.y = value as number;
        break;
      case TilingSpriteProps.TileX:
        item.tilePosition.x = (value as number) % item.texture.width;
        break;
      case TilingSpriteProps.TileY:
        item.tilePosition.y = (value as number) % item.texture.height;
        break;
      case TilingSpriteProps.UvRespectAnchor:
        item.uvRespectAnchor = value as boolean;
        break;
    }
  });
};

/** Applies base filter options and dispatches specialized alpha, blur, and noise settings to their Pixi properties. */
const updateFilterProps = <T extends PIXI.Filter>(item: T, updatedProperties?: FilterPropsMap) => {
  updatedProperties?.forEach(/** Routes each changed filter value to its matching configuration. */ (value, key) => {
    switch (key) {
      case FilterProps.AutoFit:
        item.clipToViewport = value as boolean;
        break;
      case FilterProps.BlendMode:
        item.blendMode = BlendModesMap.get(value as BlendModes) ?? 'normal';
        break;
      case FilterProps.Enabled:
        item.enabled = value as boolean;
        break;
      case FilterProps.Padding:
        item.padding = value as number;
        break;
      case FilterProps.Resolution:
        item.resolution = value as number;
        break;
      case FilterProps.Alpha:
        ((item as unknown) as PIXI.AlphaFilter).alpha = value as number;
        break;
      case FilterProps.Blur:
        ((item as unknown) as PIXI.BlurFilter).strength = value as number;
        break;
      case FilterProps.BlurX:
        ((item as unknown) as PIXI.BlurFilter).strengthX = value as number;
        break;
      case FilterProps.BlurY:
        ((item as unknown) as PIXI.BlurFilter).strengthY = value as number;
        break;
      case FilterProps.Quality:
        ((item as unknown) as PIXI.BlurFilter).quality = value as number;
        break;
      case FilterProps.RepeatEdgePixels:
        ((item as unknown) as PIXI.BlurFilter).repeatEdgePixels = value as boolean;
        break;
      case FilterProps.Noise:
        ((item as unknown) as PIXI.NoiseFilter).noise = value as number;
        break;
      case FilterProps.Seed:
        ((item as unknown) as PIXI.NoiseFilter).seed = value as number;
        break;
    }
  });
};

/**
 * Tracks prop values and reports updates for the corresponding Pixi setters.
 * @param props - Reactive values to observe by key and identity.
 * @returns The initial values on mount and the latest changed values after an update.
 */
export const useUpdatedProps = <S extends { [K in string]?: PixiPropsValue }>(props: S) => {
  const [state, setState] = useState<Map<string, PixiPropsValue>>(propsToMap(props));
  const [updatedProperties, setUpdatedProperties] = useState(state);

  useEffect(/** Publishes the current prop diff when one or more tracked values change. */ () => {
    const updatedMap = getMapUpdate(state, props);

    if (updatedMap.size > 0) {
      setUpdatedProperties(updatedMap);
      setState(propsToMap(props));
    }
  }, [props, state]);

  return updatedProperties;
};

/** Applies only supplied display-object props and repeats their initial application when the native object changes. */
export const useGenericProps = <T extends PIXI.Container>(item: T, props: GenericType) => {
  const { update } = useContext(RenderingContext);
  const previous = useRef<{ item: T; props: GenericPropsMap } | undefined>(undefined);

  useEffect(/** Compares controlled props for the current native object and requests a redraw after changes. */ () => {
    const next = propsToMap(props) as GenericPropsMap;
    const before = previous.current?.item === item ? previous.current.props : undefined;
    const changed = new Map<GenericProps, PropValue>();

    for (const [key, value] of next) {
      if (value !== before?.get(key)) changed.set(key, value);
    }
    if (before) {
      for (const [key, value] of before) {
        if (value !== undefined && !next.has(key)) changed.set(key, undefined);
      }
    }

    previous.current = { item, props: next };
    if (changed.size > 0) {
      updateGenericProps(item, changed);
      update();
    }
  }, [item, props, update]);
};

/** Synchronizes sprite anchor and pixel alignment props with the renderable. */
export const useSpriteProps = <T extends PIXI.Container & { anchor: PIXI.PointData; roundPixels: boolean }>(sprite: T, props: SpritePropsType) => {
  const { update } = useContext(RenderingContext);
  const updatedProperties = useUpdatedProps(props);

  useEffect(/** Applies sprite property changes and marks the scene dirty. */ () => {
    updateSpriteProps(sprite, updatedProperties as SpritePropsMap);
    update();
  }, [updatedProperties, update, sprite]);
};

/** Synchronizes tint and blending props with the Pixi display object. */
export const useGraphicsProps = <T extends PIXI.Container>(graphics: T, props: GraphicsPropsType) => {
  const { update } = useContext(RenderingContext);
  const updatedProperties = useUpdatedProps(props);

  useEffect(/** Applies graphics property changes and marks the scene dirty. */ () => {
    updateGraphicsProps(graphics, updatedProperties as GraphicsPropsMap);
    update();
  }, [updatedProperties, update, graphics]);
};

/**
 * Builds a Pixi transform matrix and recalculates it when any component changes.
 * @param x - Horizontal translation in scene units.
 * @param y - Vertical translation in scene units.
 * @param pivotX - Horizontal pivot coordinate.
 * @param pivotY - Vertical pivot coordinate.
 * @param scaleX - Horizontal scale multiplier.
 * @param scaleY - Vertical scale multiplier.
 * @param rotation - Rotation in radians.
 * @param skewX - Horizontal skew in radians.
 * @param skewY - Vertical skew in radians.
 * @returns The matrix representing the current transform.
 */
export const useTransformMatrix = (
  x = 0,
  y = 0,
  pivotX = 0,
  pivotY = 0,
  scaleX = 1,
  scaleY = 1,
  rotation = 0, // Rotation in radians
  skewX = 0,
  skewY = 0
) => {
  const [matrix, setMatrix] = useState(new PIXI.Matrix());

  useEffect(/** Recalculates the matrix from the current transform values. */ () => {
    const newMatrix = new PIXI.Matrix();

    newMatrix.setTransform(x, y, pivotX, pivotY, scaleX, scaleY, rotation, skewX, skewY);

    setMatrix(newMatrix);
  }, [x, y, pivotX, pivotY, scaleX, scaleY, rotation, skewX, skewY]);

  return matrix;
};

/** Applies the supplied position relative to the parent dimensions. A nonzero alignment also becomes the sprite's anchor on that axis. */
export const useAlignedPosition = <T extends PIXI.Container & { anchor: PIXI.PointData; roundPixels: boolean }>(sprite: T, props: GenericType & SpritePropsType) => {
  const { update } = useContext(RenderingContext);
  const { width: parentWidth, height: parentHeight } = useContext(ParentContext);
  const { x = 0, y = 0, alignX, alignY } = props;

  useEffect(/** Positions the sprite relative to the parent's width. */ () => {
    if (alignX) {
      sprite.x = parentWidth * alignX + x;
      sprite.anchor.x = alignX;
    } else {
      sprite.x = x;
    }
    update();
  }, [update, sprite, parentWidth, x, alignX]);

  useEffect(/** Positions the sprite relative to the parent's height. */ () => {
    if (alignY) {
      sprite.y = parentHeight * alignY + y;
      sprite.anchor.y = alignY;
    } else {
      sprite.y = y;
    }
    update();
  }, [update, sprite, parentHeight, y, alignY]);
};

/** Synchronizes the repeating texture's tile transform and sampling options with the tiling sprite. */
export const useTilingSpriteProps = <T extends PIXI.TilingSprite>(sprite: T, props: TilingSpritePropsType) => {
  const { update } = useContext(RenderingContext);
  const updatedProperties = useUpdatedProps(props);

  useEffect(/** Applies tile property changes and marks the scene dirty. */ () => {
    updateTilingSpriteProps(sprite, updatedProperties as TilingSpritePropsMap);
    update();
  }, [updatedProperties, update, sprite]);
};

/** Synchronizes the filter's supported reactive props and requests a redraw after applying them. */
export const useFilterProps = <T extends PIXI.Filter>(filter: T, props: AllFilterProps) => {
  const { update } = useContext(RenderingContext);
  const updatedProperties = useUpdatedProps(props);

  useEffect(/** Applies filter property changes and marks the scene dirty. */ () => {
    updateFilterProps(filter, updatedProperties as FilterPropsMap);
    update();
  }, [updatedProperties, update, filter]);
};

/**
 * Registers a wrapper-owned listener and removes that exact listener during cleanup.
 * @param item - Pixi object that emits the event.
 * @param event - Pixi event name.
 * @param callback - Optional React handler.
 */
export const useEvent = <T extends PIXI.Container>(item: T, event: Events, callback?: EventListener) => {
  useEffect(/** Subscribes only when a handler is supplied. */ () => {
    if (!callback) return;

    /** Keeps this subscription distinct even if native code registers the same callback. */
    const listener: EventListener = (...args) => callback(...args);
    item.on(event, listener);
    return /** Removes only the wrapper's listener. */ () => {
      item.off(event, listener);
    };
  }, [callback, item, event]);
};

/** Maps reactive interaction props to Pixi events. The scene attachment hook manages added and removed events. */
export const useDisplayObjectEvents = <T extends PIXI.Container>(item: T, callbacks: GenericEventType) => {
  const {
    onClick,
    onMouseDown,
    onMouseMove,
    onMouseOut,
    onMouseOver,
    onMouseUp,
    onMouseUpOutside,
    onPointerCancel,
    onPointerDown,
    onPointerMove,
    onPointerOut,
    onPointerOver,
    onPointerTap,
    onPointerUp,
    onPointerUpOutside,
    onRemovedFrom,
    onRightClick,
    onRightDown,
    onRightUp,
    onRightUpOutside,
    onTap,
    onTouchCancel,
    onTouchEnd,
    onTouchEndOutside,
    onTouchMove,
    onTouchStart,
    onChildAdded
  } = callbacks;

  useEvent(item, Events.Click, onClick);
  useEvent(item, Events.MouseDown, onMouseDown);
  useEvent(item, Events.MouseMove, onMouseMove);
  useEvent(item, Events.MouseOut, onMouseOut);
  useEvent(item, Events.MouseOver, onMouseOver);
  useEvent(item, Events.MouseUp, onMouseUp);
  useEvent(item, Events.MouseUpOutside, onMouseUpOutside);
  useEvent(item, Events.PointerCancel, onPointerCancel);
  useEvent(item, Events.PointerDown, onPointerDown);
  useEvent(item, Events.PointerMove, onPointerMove);
  useEvent(item, Events.PointerOut, onPointerOut);
  useEvent(item, Events.PointerOver, onPointerOver);
  useEvent(item, Events.PointerTap, onPointerTap);
  useEvent(item, Events.PointerUp, onPointerUp);
  useEvent(item, Events.PointerUpOutside, onPointerUpOutside);
  useEvent(item, Events.RemovedFrom, onRemovedFrom);
  useEvent(item, Events.RightClick, onRightClick);
  useEvent(item, Events.RightDown, onRightDown);
  useEvent(item, Events.RightUp, onRightUp);
  useEvent(item, Events.RightUpOutside, onRightUpOutside);
  useEvent(item, Events.Tap, onTap);
  useEvent(item, Events.TouchCancel, onTouchCancel);
  useEvent(item, Events.TouchEnd, onTouchEnd);
  useEvent(item, Events.TouchEndOutside, onTouchEndOutside);
  useEvent(item, Events.TouchMove, onTouchMove);
  useEvent(item, Events.TouchStart, onTouchStart);
  useEvent(item, Events.ChildAdded, onChildAdded);
};
