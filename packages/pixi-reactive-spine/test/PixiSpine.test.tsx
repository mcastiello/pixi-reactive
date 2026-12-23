// @vitest-environment jsdom
import { createRequire } from 'node:module';
import type { Container } from 'pixi.js';
import type { Spine as SpineInstance } from '@esotericsoftware/spine-pixi-v8';
import React from 'react';
import { expect, it, vi } from 'vitest';
import { act, importPixiWithCanvas, render } from '../../pixi-reactive/test/render';

const PIXI = await importPixiWithCanvas();
const {
  AABBRectangleBoundsProvider, Animation, AtlasAttachmentLoader, BoneData, SkeletonData, SkeletonJson, Skin, Spine,
  SpineDebugRenderer, SpineTexture, TextureAtlas,
} = await import('@esotericsoftware/spine-pixi-v8');
const loadPackage = createRequire(import.meta.url);
const { AnimationContext, ParentContext, PixiContainer, RenderingContext, TextureContext } = await import('@mcastiello/pixi-reactive');
const { default: PixiSpine } = await import('../src/components/PixiSpine');

/** Builds a minimal Spine skeleton with a track and two skins for runtime tests. */
function makeSkeleton() {
  const data = new SkeletonData();
  data.bones.push(new BoneData(0, 'root', null));
  data.animations.push(new Animation('walk', [], 2));
  data.animations.push(new Animation('idle', [], 1));
  data.skins.push(new Skin('default'), new Skin('costume'));
  data.defaultSkin = data.skins[0];
  return data;
}

/** Creates atlas-backed data with a narrower alternate skin and an authored animation event. */
function makeTexturedRig() {
  const json = {
    skeleton: { spine: '4.3.15' },
    bones: [{ name: 'root' }, { name: 'tip', parent: 'root' }],
    slots: [{ name: 'body', bone: 'root', attachment: 'square' }],
    skins: [
      { name: 'default', attachments: { body: { square: { width: 16, height: 16 } } } },
      { name: 'narrow', attachments: { body: { square: { width: 8, height: 16 } } } },
    ],
    events: { step: { int: 7 } },
    animations: {
      walk: {
        bones: { root: { translate: [{ x: 0 }, { time: 1, x: 8 }] } },
        events: [{ time: 0.1, name: 'step' }],
      },
      idle: { bones: { root: { translate: [{ x: 0 }, { time: 1, x: 0 }] } } },
    },
  };
  const atlas = new TextureAtlas('sheet.png\nsize: 16, 16\nsquare\nbounds: 0, 0, 16, 16\n');
  const source = new PIXI.TextureSource({ width: 16, height: 16 });
  atlas.pages[0].setTexture(SpineTexture.from(source));
  const data = new SkeletonJson(new AtlasAttachmentLoader(atlas)).readSkeletonData(json);
  return { atlas, data, json };
}

/** Supplies a real Pixi stage, loaded resources, and deterministic scene frames to the Spine wrapper. */
function makeScene(stage: Container, resources: Record<string, unknown> = {}) {
  const update = vi.fn();
  /** Renders the rig with the specified elapsed milliseconds and frame identifier. */
  function scene(props: React.ComponentProps<typeof PixiSpine>, frameId = 0, elapsed = 0) {
    const frame = { frameId, elapsed, fps: 0, averageFps: 0, minFps: 0, maxFps: 0, history: [] };
    return (
      <RenderingContext.Provider value={{
        stage, update, renderId: 0, width: 100, height: 100,
        /** The test mounts display objects without allocating a renderer. */
        getTexture: () => undefined,
      }}>
        <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
          <TextureContext.Provider value={{ textures: {}, resources }}>
            <AnimationContext.Provider value={frame}>
              <PixiSpine {...props} />
            </AnimationContext.Provider>
          </TextureContext.Provider>
        </ParentContext.Provider>
      </RenderingContext.Provider>
    );
  }
  return { scene, update };
}

it('preserves externally parsed textured attachments in the shipped CommonJS runtime', /** Checks both native class identity and actual attachment bounds. */ () => {
  const commonJSCore = loadPackage('@mcastiello/pixi-reactive') as typeof import('@mcastiello/pixi-reactive');
  const commonJSPixi = loadPackage('pixi.js') as typeof import('pixi.js');
  const { PixiSpine: packaged } = loadPackage('../dist/index.js') as typeof import('../src');
  const PackagedSpine = packaged;
  const stage = new commonJSPixi.Container();
  const { atlas, data } = makeTexturedRig();
  const view = render(
    <commonJSCore.ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
      <commonJSCore.TextureContext.Provider value={{ textures: {}, resources: { rig: data } }}>
        <PackagedSpine resource="rig" />
      </commonJSCore.TextureContext.Provider>
    </commonJSCore.ParentContext.Provider>,
  );
  try {
    const rig = stage.children[0]?.children[0] as SpineInstance;
    expect(rig).toBeInstanceOf(commonJSPixi.Container);
    expect(rig.getLocalBounds()).toMatchObject({ width: 16, height: 16 });
  } finally {
    view.unmount();
    atlas.dispose();
  }
});

it('plays and stops a track and destroys replaced skeletons', /** Exercises skin changes, frame timing, and cleanup using a real Spine instance. */ () => {
  const stage = new PIXI.Container();
  const resources = { hero: makeSkeleton() };
  const update = vi.fn();
  const advance = vi.spyOn(Spine.prototype, 'update');
  const destroy = vi.spyOn(Spine.prototype, 'destroy');

  /** Supplies deterministic frame timing and selectable resources to the Spine component. */
  function scene(frameId: number, elapsed: number, animation?: string, resource = 'hero', skin?: string, trackIndex = 1) {
    const frame = { frameId, elapsed, fps: 0, averageFps: 0, minFps: 0, maxFps: 0, history: [] };
    return (
      <RenderingContext.Provider value={{
        stage,
        /** The test skeleton has no attachments that require render textures. */
        getTexture: () => undefined,
        update, renderId: 0, width: 100, height: 100,
      }}>
        <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
          <TextureContext.Provider value={{ textures: {}, resources }}>
            <AnimationContext.Provider value={frame}>
              <PixiSpine name="rig" resource={resource} animation={animation} trackIndex={trackIndex} loop skin={skin} speed={2} />
            </AnimationContext.Provider>
          </TextureContext.Provider>
        </ParentContext.Provider>
      </RenderingContext.Provider>
    );
  }

  const view = render(scene(0, 0, 'walk', 'hero', 'costume'));
  const container = stage.getChildByName('rig') as Container;
  const skeleton = container.children[0] as SpineInstance;
  expect(skeleton).toBeInstanceOf(Spine);
  expect(skeleton.autoUpdate).toBe(false);
  expect(skeleton.skeleton.skin.name).toBe('costume');
  expect(skeleton.state.timeScale).toBe(2);
  expect(skeleton.state.getTrack(1)).toMatchObject({ animation: { name: 'walk' }, loop: true });

  advance.mockClear();
  update.mockClear();
  view.update(scene(1, 250, 'walk', 'hero', 'costume'));
  expect(advance).toHaveBeenLastCalledWith(0.25);
  expect(skeleton.state.getTrack(1)?.trackTime).toBeCloseTo(0.5);
  expect(update.mock.invocationCallOrder.some(
    /** Checks that a redraw was requested after the animation advanced. */
    (order) => order > advance.mock.invocationCallOrder.at(-1)!,
  )).toBe(true);

  view.update(scene(2, 0, 'walk', 'hero', 'costume', 2));
  expect(skeleton.state.getTrack(1)).toBeNull();
  expect(skeleton.state.getTrack(2)?.animation?.name).toBe('walk');

  view.update(scene(3, 250, 'unknown', 'hero', undefined, 2));
  expect(skeleton.state.getTrack(2)).toBeNull();
  expect(skeleton.skeleton.skin).toBeNull();
  advance.mockClear();
  view.update(scene(4, 250, 'unknown', 'hero', undefined, 2));
  expect(advance).not.toHaveBeenCalled();

  view.update(scene(5, 0, 'walk', 'missing'));
  expect(destroy.mock.contexts).toContain(skeleton);
  expect(container.children).toHaveLength(0);

  view.update(scene(6, 0, 'walk'));
  const replacement = container.children[0];
  expect(replacement).not.toBe(skeleton);
  view.unmount();
  expect(destroy.mock.contexts).toEqual([skeleton, replacement]);
  expect(stage.children).toHaveLength(0);
});

it('refreshes idle Spine bounds after changing skins', /** Checks view invalidation without a playing track. */ () => {
  const stage = new PIXI.Container();
  const { atlas, data } = makeTexturedRig();
  const resources = { hero: data };

  /** Renders the rig with the selected skin and no animation. */
  function scene(skin: string) {
    return (
      <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
        <TextureContext.Provider value={{ textures: {}, resources }}>
          <PixiSpine resource="hero" skin={skin} />
        </TextureContext.Provider>
      </ParentContext.Provider>
    );
  }

  const view = render(scene('default'));
  try {
    const rig = stage.children[0].children[0] as SpineInstance;
    expect(rig.getLocalBounds().width).toBe(16);
    view.update(scene('narrow'));
    expect(rig.getLocalBounds().width).toBe(8);
    view.update(scene('default'));
    expect(rig.getLocalBounds().width).toBe(16);
  } finally {
    view.unmount();
    atlas.dispose();
  }
});

it('waits for the atlas and builds a skeleton from Pixi Assets aliases', /** Verifies a textured attachment mounts once both assets are available. */ () => {
  const skeleton = 'test-spine-skeleton';
  const atlas = 'test-spine-atlas';
  const stage = new PIXI.Container();
  const skeletonAsset = {
    skeleton: { spine: '4.3.15' },
    bones: [{ name: 'root' }],
    slots: [{ name: 'body', bone: 'root', attachment: 'square' }],
    skins: [{ name: 'default', attachments: { body: { square: { width: 16, height: 16 } } } }],
  };
  const atlasAsset = new TextureAtlas('sheet.png\nsize: 16, 16\nsquare\nbounds: 0, 0, 16, 16\n');
  const source = new PIXI.TextureSource({ width: 16, height: 16 });
  atlasAsset.pages[0].setTexture(SpineTexture.from(source));

  /** Re-renders the alias-based skeleton when the loaded resources change. */
  function scene(resources: Record<string, unknown>) {
    return (
      <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
        <TextureContext.Provider value={{ textures: {}, resources }}>
          <PixiSpine resource={skeleton} atlas={atlas} />
        </TextureContext.Provider>
      </ParentContext.Provider>
    );
  }

  PIXI.Assets.cache.set(skeleton, skeletonAsset);
  try {
    const view = render(scene({}));
    const rig = stage.children[0];
    expect(rig.children).toHaveLength(0);
    PIXI.Assets.cache.set(atlas, atlasAsset);
    view.update(scene({ [skeleton]: skeletonAsset, [atlas]: atlasAsset }));
    const component = rig.children[0] as InstanceType<typeof Spine>;
    expect(component).toBeInstanceOf(Spine);
    expect(component.skeleton.bones[0].data.name).toBe('root');
    expect(component.getLocalBounds()).toMatchObject({ width: 16, height: 16 });
    expect(component.unloadFromCache()).toBe(false);
    view.unmount();
  } finally {
    PIXI.Assets.cache.remove(skeleton);
    if (PIXI.Assets.cache.has(atlas)) PIXI.Assets.cache.remove(atlas);
    atlasAsset.dispose();
  }
});

it('reparses replaced or revised skeleton content under the same asset alias', /** Checks that old native cache entries cannot mask updated JSON. */ () => {
  const { atlas, json } = makeTexturedRig();
  const skeletonKey = 'replace-rig';
  const atlasKey = 'replace-atlas';
  PIXI.Assets.cache.set(skeletonKey, json);
  PIXI.Assets.cache.set(atlasKey, atlas);
  const ref = React.createRef<SpineInstance>();
  const onReady = vi.fn();
  const { scene } = makeScene(new PIXI.Container());
  const props = { ref, onReady, resource: skeletonKey, atlas: atlasKey };
  const view = render(scene(props));

  try {
    const original = ref.current!;
    expect(original.skeleton.findBone('tip')).toBeTruthy();
    const replacement = { ...json, bones: [{ name: 'root' }, { name: 'replacement', parent: 'root' }] };
    PIXI.Assets.cache.remove(skeletonKey);
    PIXI.Assets.cache.set(skeletonKey, replacement);
    view.update(scene(props));
    expect(ref.current).not.toBe(original);
    expect(ref.current?.skeleton.findBone('replacement')).toBeTruthy();
    expect(original.destroyed).toBe(true);

    replacement.bones[1].name = 'revised';
    view.update(scene({ ...props, assetRevision: 1 }));
    expect(ref.current?.skeleton.findBone('revised')).toBeTruthy();
    expect(onReady).toHaveBeenCalledTimes(3);
  } finally {
    view.unmount();
    PIXI.Assets.cache.remove(skeletonKey);
    PIXI.Assets.cache.remove(atlasKey);
    atlas.dispose();
  }
  expect(ref.current).toBeNull();
});

it('updates native debug and bounds controls independently of asset parser settings', /** Verifies scale changes reparse assets while renderer options keep the live rig. */ () => {
  const { atlas, json } = makeTexturedRig();
  const { scene } = makeScene(new PIXI.Container(), { hero: json, sheet: atlas });
  const ref = React.createRef<SpineInstance>();
  const bounds = new AABBRectangleBoundsProvider(-4, -5, 40, 50);
  const props = { ref, resource: 'hero', atlas: 'sheet', skeletonScale: 2, allowMissingRegions: true };
  const view = render(scene(props));

  try {
    const rig = ref.current!;
    expect(rig.getLocalBounds()).toMatchObject({ width: 32, height: 32 });
    view.update(scene({ ...props, boundsProvider: bounds, debug: true }));
    expect(ref.current).toBe(rig);
    expect(rig.getLocalBounds()).toMatchObject({ x: -4, y: -5, width: 40, height: 50 });
    expect(rig.debug).toBeInstanceOf(SpineDebugRenderer);
    view.update(scene({ ...props, debug: false }));
    expect(rig.debug).toBeUndefined();
    expect(rig.getLocalBounds().width).toBe(32);
    view.update(scene({ ...props, skeletonScale: 0.5 }));
    expect(rig.destroyed).toBe(true);
    expect(ref.current?.getLocalBounds().width).toBe(8);
  } finally {
    view.unmount();
    atlas.dispose();
  }
});

it('configures independent tracks, queues, mix settings, events, and pausing through React props', /** Exercises native playback using equivalent and changed React values. */ () => {
  const { atlas, data } = makeTexturedRig();
  const { scene, update } = makeScene(new PIXI.Container());
  const ref = React.createRef<SpineInstance>();
  const onReady = vi.fn();
  const onAnimationStart = vi.fn();
  const onAnimationEvent = vi.fn();
  const onAnimationInterrupt = vi.fn();
  const onAnimationEnd = vi.fn();
  const onAnimationDispose = vi.fn();
  const onBeforeUpdateWorldTransforms = vi.fn();
  const onAfterUpdateWorldTransforms = vi.fn();

  /** Recreates the same settings to model ordinary parent rerenders. */
  function playlist() {
    return [
      { index: 0, animation: 'walk', loop: true, timeScale: 1.5, queue: [{ animation: 'idle', delay: 0.8, mixDuration: 0.15 }] },
      { index: 2, animation: 'idle', alpha: 0.4 },
    ];
  }

  const props = {
    ref, skeletonData: data, defaultMix: 0.1, mixes: [{ from: 'walk', to: 'idle', duration: 0.25 }],
    onReady, onAnimationStart, onAnimationEvent, onAnimationInterrupt, onAnimationEnd, onAnimationDispose,
    onBeforeUpdateWorldTransforms, onAfterUpdateWorldTransforms,
  };
  const view = render(scene({ ...props, tracks: playlist() }));
  try {
    const rig = ref.current!;
    expect(onReady).toHaveBeenCalledExactlyOnceWith(rig);
    expect(rig.state.data.defaultMix).toBe(0.1);
    expect(rig.state.data.getMix(data.findAnimation('walk')!, data.findAnimation('idle')!)).toBe(0.25);
    const first = rig.state.getTrack(0)!;
    expect(first).toMatchObject({ animation: { name: 'walk' }, timeScale: 1.5, next: { animation: { name: 'idle' }, mixDuration: 0.15 } });
    expect(rig.state.getTrack(2)).toMatchObject({ animation: { name: 'idle' }, alpha: 0.4 });
    expect(onAnimationStart).toHaveBeenCalledWith(first);

    update.mockClear();
    view.update(scene({ ...props, tracks: playlist() }, 1, 150));
    expect(rig.state.getTrack(0)).toBe(first);
    expect(onAnimationEvent).toHaveBeenCalledWith(first, expect.objectContaining({ data: expect.objectContaining({ name: 'step' }) }));
    expect(update).toHaveBeenCalled();
    expect(onBeforeUpdateWorldTransforms).toHaveBeenCalledWith(rig);
    expect(onAfterUpdateWorldTransforms).toHaveBeenCalledWith(rig);

    const time = first.trackTime;
    view.update(scene({ ...props, tracks: playlist(), paused: true }, 2, 200));
    expect(first.trackTime).toBe(time);
    view.update(scene({ ...props, tracks: playlist() }, 3, 100));
    expect(first.trackTime).toBeGreaterThan(time);

    view.update(scene({ ...props, tracks: [{ index: 0, animation: null, mixDuration: 0.2 }] }, 4));
    expect(rig.state.getTrack(2)).toBeNull();
    expect(rig.state.getTrack(0)?.mixDuration).toBe(0.2);
    expect(onAnimationInterrupt).toHaveBeenCalled();
    expect(onAnimationEnd).toHaveBeenCalled();
    expect(onAnimationDispose).toHaveBeenCalled();
  } finally {
    view.unmount();
    atlas.dispose();
  }
});

it('keeps native tracks, queues an empty animation, and reports completion to the latest callback', /** Reconciles only managed tracks, including during callback and mix changes. */ () => {
  const { scene } = makeScene(new PIXI.Container());
  const ref = React.createRef<SpineInstance>();
  const original = vi.fn();
  const onAnimationComplete = vi.fn();
  const props = { ref, skeletonData: makeSkeleton() };
  const tracks = [
    { index: -1, animation: 'idle' },
    { index: 1.5, animation: 'idle' },
    { index: 0, animation: 'idle', reverse: true, mixDuration: 0.2, queue: [{ animation: 'missing' }, { animation: null, delay: 1.5 }] },
  ];
  const view = render(scene({ ...props, tracks, onAnimationComplete: original }));

  try {
    const rig = ref.current!;
    const track = rig.state.getTrack(0)!;
    expect(rig.state.tracks.filter(Boolean)).toHaveLength(1);
    expect(track).toMatchObject({ reverse: true, mixDuration: 0.2, next: { delay: 1.5, mixDuration: 0 } });
    const nativeTrack = rig.state.setAnimation(3, 'walk', true);
    const nativeMix = rig.state.data;
    nativeMix.defaultMix = 0.35;
    view.update(scene({ ...props, tracks, onAnimationComplete, mixes: [{ from: 'missing', to: 'idle', duration: 1 }] }, 1, 1200));
    expect(onAnimationComplete).toHaveBeenCalledExactlyOnceWith(track);
    expect(original).not.toHaveBeenCalled();
    expect(rig.state.data.defaultMix).toBe(0.35);
    expect(rig.state.getTrack(0)).toBe(track);
    view.update(scene({ ...props, onAnimationComplete }, 2));
    expect(rig.state.data).toBe(nativeMix);
    expect(rig.state.getTrack(0)).toBeNull();
    expect(rig.state.getTrack(3)).toBe(nativeTrack);
  } finally {
    view.unmount();
  }
});

it('composes skins, sets attachments and bone positions, and mounts React children into a native slot', /** Checks declarative rig changes and the descendant runtime escape hatch. */ async () => {
  const { PixiSpineSlot, useSpine } = await import('../src');
  const { atlas, data } = makeTexturedRig();
  const { scene } = makeScene(new PIXI.Container());
  const ref = React.createRef<SpineInstance>();
  const readContext = vi.fn();
  const props = { ref, skeletonData: data, skin: 'default', skins: ['missing', 'narrow'], bones: { tip: { x: 12, y: 0 }, missing: { x: 1, y: 1 } } };

  /** Reads the native instance available to a child inside the slot. */
  function Probe() {
    readContext(useSpine());
    return null;
  }

  const view = render(scene({
    ...props,
    children: (
      <PixiSpineSlot slot="body" followAttachmentTimeline followSlotColor>
        <PixiContainer name="badge" />
        <Probe />
      </PixiSpineSlot>
    ),
  }));
  try {
    const rig = ref.current!;
    expect(rig.getLocalBounds().width).toBe(8);
    expect(rig.skeleton.findBone('tip')?.appliedPose.x).toBeCloseTo(12);
    const slot = rig.getSlotObject('body')!;
    expect(slot.getChildByLabel('badge')?.parent).toBe(slot);
    expect(readContext).toHaveBeenCalledWith(rig);

    view.update(scene({ ...props, attachments: { body: null } }));
    expect(rig.skeleton.findSlot('body')?.appliedPose.attachment).toBeNull();
    expect(rig.getSlotObject('body')).toBeUndefined();
    view.update(scene({ ref, skeletonData: data, attachments: { body: 'missing', missing: null }, children: <PixiSpineSlot slot={0} /> }));
    expect(rig.skeleton.findSlot('body')?.appliedPose.attachment?.name).toBe('square');
    expect(rig.skeleton.findBone('tip')?.appliedPose.x).toBe(0);
    expect(rig.getSlotObject('body')).toBeDefined();
    view.update(scene({ ...props, attachments: { body: 'square' }, children: <PixiSpineSlot slot="missing" /> }));
    expect(rig.skeleton.findSlot('body')?.appliedPose.attachment?.name).toBe('square');
    expect(rig.getSlotObject('body')).toBeUndefined();
  } finally {
    view.unmount();
    atlas.dispose();
  }
});

it('uses an alternative ticker and keeps its lifetime with the caller', /** Confirms a custom ticker advances the rig and is detached on unmount. */ () => {
  const ticker = new PIXI.Ticker();
  ticker.autoStart = false;
  const destroy = vi.spyOn(ticker, 'destroy');
  const data = makeSkeleton();
  const { scene, update } = makeScene(new PIXI.Container());
  const ref = React.createRef<SpineInstance>();
  const props = { ref, skeletonData: data, animation: 'walk', ticker };
  const view = render(scene(props));

  try {
    const track = ref.current!.state.getTrack(0)!;
    view.update(scene(props, 1, 200));
    expect(track.trackTime).toBe(0);
    update.mockClear();
    act(/** Advances the caller-owned ticker without advancing the canvas clock. */ () => {
      ticker.lastTime = 0;
      ticker.update(50);
    });
    expect(track.trackTime).toBeGreaterThan(0);
    expect(update).toHaveBeenCalled();
    view.unmount();
    expect(ticker.count).toBe(0);
    expect(destroy).not.toHaveBeenCalled();
  } finally {
    view.unmount();
    ticker.destroy();
  }
});
