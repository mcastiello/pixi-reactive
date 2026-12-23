import type { AnimationStateListener } from '@esotericsoftware/spine-core';
import { Spine } from '@esotericsoftware/spine-pixi-v8';
import { Container, type Ticker } from 'pixi.js';
import React, { type PropsWithChildren, useCallback, useContext, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AnimationContext,
  PixiDisplayObject,
  PropsContext,
  RenderingContext,
  TextureContext,
  usePropsContext,
} from '@mcastiello/pixi-reactive';
import type { PixiSpineProps } from '../props';
import { readSpineData, resolveSpineAsset } from '../spineAssets';
import { SpineContext } from '../spineContext';
import { useSpinePlayback } from '../spinePlayback';
import { useSpineRig } from '../spineRig';

/** Checks whether time can advance a native playlist, physics constraint, or runtime update hook. */
function advancesWithTime(spine: Spine, props: PixiSpineProps) {
  return spine.state.tracks.some(Boolean) || spine.skeleton.constraints.length > 0 ||
    Boolean(props.onBeforeUpdateWorldTransforms || props.onAfterUpdateWorldTransforms);
}

/** Renders a Spine rig, reconciles declarative controls, and exposes the mounted native instance. */
const PixiSpine: React.FC<PropsWithChildren<PixiSpineProps>> = (props) => {
  const {
    children, ref, skeletonData, assetRevision, skeletonScale = 1, allowMissingRegions = false, darkTint, boundsProvider,
    debug, ticker, skins, attachments, bones, tracks, defaultMix, mixes, ...pixiProps
  } = props;
  const propsContext = usePropsContext(pixiProps);
  const { properties } = propsContext;
  const { resource, atlas, loop = false, animation, trackIndex = 0, skin, speed = 1, paused = false } = properties;
  const [element] = useState(/** Creates one host container for common display object props and ordinary children. */ () => new Container());
  const { resources } = useContext(TextureContext);
  const { frameId, elapsed } = useContext(AnimationContext);
  const { update: invalidate } = useContext(RenderingContext);
  const callbacks = useRef(props);
  const invalidateRef = useRef(invalidate);
  /** Requests a render without tying the native instance's lifetime to the current callback identity. */
  const update = useCallback(/** Calls the active renderer's invalidate callback. */ () => invalidateRef.current(), []);
  const lastFrame = useRef<{ spine: Spine; id: number }>(undefined);
  const skeletonAsset = skeletonData ?? resolveSpineAsset(resource, resources);
  const atlasAsset = resolveSpineAsset(atlas, resources);
  const parsed = useMemo(/** Reparses when the actual asset identities or explicit revision change. */ () => (
    readSpineData(skeletonAsset, atlasAsset, skeletonScale, allowMissingRegions)
  ), [skeletonAsset, atlasAsset, skeletonScale, allowMissingRegions, assetRevision]);
  const source = useMemo(/** Keeps source identity stable until the parsed rig or its renderer options change. */ () => (
    parsed ? { skeletonData: parsed, darkTint, autoUpdate: false } : undefined
  ), [parsed, darkTint, assetRevision]);
  const [mounted, setMounted] = useState<{ source: NonNullable<typeof source>; spine: Spine }>();
  // Effects must ignore the old instance while its replacement is being mounted.
  const spine = mounted?.source === source ? mounted?.spine : undefined;

  useLayoutEffect(/** Makes current callbacks available without rebinding the native listeners on every render. */ () => {
    callbacks.current = props;
    invalidateRef.current = invalidate;
  }, [props, invalidate]);

  useEffect(/** Attaches a new native rig for the current asset data and owns its disposal. */ () => {
    if (!source) {
      setMounted(undefined);
      return;
    }
    const component = new Spine(source);
    element.addChildAt(component, 0);
    setMounted({ source, spine: component });
    return /** Removes the rig and releases runtime state when its source changes or it unmounts. */ () => {
      component.destroy();
      update();
    };
  }, [element, source, update]);

  useImperativeHandle<Spine | null, Spine | null>(ref, /** Publishes only the live rig through the React ref. */ () => spine ?? null, [spine]);

  useEffect(/** Bridges native animation events before declarative playback starts. */ () => {
    if (!spine) return;
    const listeners: AnimationStateListener = {
      /** Reports an entry becoming the current animation. */
      start: (entry) => callbacks.current.onAnimationStart?.(entry),
      /** Reports a current entry being replaced. */
      interrupt: (entry) => callbacks.current.onAnimationInterrupt?.(entry),
      /** Reports an entry leaving the applied tracks. */
      end: (entry) => callbacks.current.onAnimationEnd?.(entry),
      /** Reports the last point at which a pooled entry can be read. */
      dispose: (entry) => callbacks.current.onAnimationDispose?.(entry),
      /** Reports completion of a pass through an animation. */
      complete: (entry) => callbacks.current.onAnimationComplete?.(entry),
      /** Reports an event authored on a Spine timeline. */
      event: (entry, event) => callbacks.current.onAnimationEvent?.(entry, event),
    };
    spine.state.addListener(listeners);
    return /** Unregisters the unmounted component's listener. */ () => {
      if (!spine.destroyed) spine.state.removeListener(listeners);
    };
  }, [spine]);

  useEffect(/** Applies the overall playback multiplier before setting up the tracks. */ () => {
    if (spine) spine.state.timeScale = speed;
  }, [spine, speed]);

  useSpineRig(spine, callbacks, { ...props, skin, skins, attachments, bones, debug, boundsProvider }, update);

  const playlists = useMemo(/** Converts the legacy single-animation API into one managed playlist. */ () => (
    tracks ?? (animation ? [{ index: trackIndex, animation, loop }] : [])
  ), [tracks, animation, trackIndex, loop]);
  useSpinePlayback(spine, playlists, defaultMix, mixes, update);

  useEffect(/** Notifies consumers once per mounted native instance after declarative setup. */ () => {
    if (spine) {
      callbacks.current.onReady?.(spine);
      update();
    }
  }, [spine, update]);

  useEffect(/** Advances the rig once per canvas frame and invalidates the renderer when its pose changes. */ () => {
    if (!spine || ticker || (lastFrame.current?.spine === spine && lastFrame.current.id === frameId)) return;
    lastFrame.current = { spine, id: frameId };
    if (paused || !advancesWithTime(spine, callbacks.current)) return;
    if (!spine.autoUpdate) spine.update(elapsed * 0.001);
    update();
  }, [spine, ticker, paused, frameId, elapsed, update]);

  useEffect(/** Uses the caller's ticker in place of the canvas clock when supplied. */ () => {
    if (!spine || !ticker || paused) return;
    /** Advances by this ticker's elapsed milliseconds and schedules a canvas render. */
    const advance = (frame: Ticker) => {
      if (!advancesWithTime(spine, callbacks.current)) return;
      if (!spine.autoUpdate) spine.update(frame.deltaMS * 0.001);
      update();
    };
    ticker.add(advance);
    return /** Releases the subscription while leaving ownership of the ticker with the caller. */ () => {
      ticker.remove(advance);
    };
  }, [spine, ticker, paused, update]);

  return (
    <PropsContext.Provider value={propsContext}>
      <SpineContext.Provider value={spine}>
        <PixiDisplayObject item={element} destroyOnUnmount {...properties}>
          {children}
        </PixiDisplayObject>
      </SpineContext.Provider>
    </PropsContext.Provider>
  );
};

export default PixiSpine;
