import type { Container } from 'pixi.js';
import React, { PropsWithChildren, useContext, useEffect } from 'react';
import { AnimationContext, ParentContext, RenderingContext } from '../contexts';
import { useDisplayObjectEvents, useId, useParentContext, useGenericProps, useSceneElement, useImpactDetection } from '../hooks';
import { PixiDisplayObjectProps } from '../props';

/**
 * Attaches a native Pixi object and applies the supplied reactive props while it is mounted.
 * The caller retains the object on detach unless `destroyOnUnmount` is enabled.
 */
const PixiDisplayObject: React.FC<PropsWithChildren<PixiDisplayObjectProps<Container>>> = (props) => {
  const {
    item,
    children,
    destroyOnUnmount = false,
    onAdded,
    onRemoved,
    onUpdate,
    onAfterRender,
    impactArea,
    impactClassName,
    impactFilter,
    onImpact,
    detectImpacts = false,
    alpha,
    angle,
    buttonMode,
    cursor,
    interactive,
    name,
    rotation,
    visible,
    x,
    y,
    zIndex,
    pivotX,
    pivotY,
    scaleX,
    scaleY,
    skewX,
    skewY,
    width,
    height,
    sortableChildren,
    hitArea,
    filterArea,
  } = props;

  const { frameId } = useContext(AnimationContext);
  const { renderId } = useContext(RenderingContext);

  useGenericProps(item, {
    alpha,
    buttonMode,
    cursor,
    height,
    interactive,
    name,
    pivotX,
    pivotY,
    rotation: rotation ?? (angle === undefined ? undefined : angle * Math.PI / 180),
    scaleX,
    scaleY,
    skewX,
    skewY,
    sortableChildren,
    visible,
    width,
    x,
    y,
    zIndex,
    hitArea,
    filterArea,
  });
  useDisplayObjectEvents(item, props);
  useSceneElement(item, destroyOnUnmount, onAdded, onRemoved);
  const parentContext = useParentContext(item);
  useImpactDetection(item, impactArea, impactClassName, impactFilter, detectImpacts, onImpact);

  useEffect(/** Forwards the animation frame change to the object callback. */ () => {
    onUpdate?.();
  }, [frameId, onUpdate]);

  useEffect(/** Forwards the renderer pass to the object callback. */ () => {
    onAfterRender?.();
  }, [renderId, onAfterRender]);

  return <ParentContext.Provider value={parentContext}>{children}</ParentContext.Provider>;
};

/** Applies the built-in components' declarative defaults to objects that those components create and own. */
export const OwnedPixiDisplayObject: typeof PixiDisplayObject = (props) => {
  const name = useId(props.name);
  return (
    <PixiDisplayObject
      {...props}
      alpha={props.alpha ?? 1}
      buttonMode={props.buttonMode ?? false}
      interactive={props.interactive ?? false}
      visible={props.visible ?? true}
      pivotX={props.pivotX ?? 0}
      pivotY={props.pivotY ?? 0}
      scaleX={props.scaleX ?? 1}
      scaleY={props.scaleY ?? 1}
      skewX={props.skewX ?? 0}
      skewY={props.skewY ?? 0}
      sortableChildren={props.sortableChildren ?? false}
      name={name}
      rotation={props.rotation ?? (props.angle === undefined ? 0 : undefined)}
      x={props.x ?? 0}
      y={props.y ?? 0}
      zIndex={props.zIndex ?? (props.item.parent?.children.length || 0)}
      destroyOnUnmount
    />
  );
};

export default PixiDisplayObject;
