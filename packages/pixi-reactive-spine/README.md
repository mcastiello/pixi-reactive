# @mcastiello/pixi-reactive-spine

Integrate Spine 4.3 animations into Pixi Reactive with the official [Spine runtime for PixiJS 8](https://esotericsoftware.com/spine-pixi).

[![NPM](https://img.shields.io/npm/v/@mcastiello/pixi-reactive-spine.svg)](https://www.npmjs.com/package/@mcastiello/pixi-reactive-spine)

## Install

```bash
npm install @mcastiello/pixi-reactive-spine
```
or
```bash
pnpm add @mcastiello/pixi-reactive-spine
```

## Usage

Pass the names of a skeleton and atlas from `PixiCanvas` to `PixiSpine`. Export both assets using Spine 4.3 and place the atlas images beside the atlas file.

```tsx
import { PixiCanvas } from '@mcastiello/pixi-reactive';
import { PixiSpine } from '@mcastiello/pixi-reactive-spine';

const textures = {
  character: '/spine/character.skel',
  characterAtlas: '/spine/character.atlas',
};

export function Character() {
  return (
    <PixiCanvas height={300} textures={textures}>
      <PixiSpine resource="character" atlas="characterAtlas" animation="walk" loop />
    </PixiCanvas>
  );
}
```

If the resource already contains a `SkeletonData` instance, `resource` alone is enough. You can also pass it as `skeletonData`. `PixiSpine` reads the current Pixi asset entries when rendering, so replacing an externally managed alias picks up the new assets on the next render. Change `assetRevision` to refresh assets modified in place.

## Playback and rig controls

Use `animation`, `trackIndex`, and `loop` to control a single animation. For layered or queued playback, pass a `tracks` array with one entry per track index. `tracks` takes precedence over the single-animation props. Changing an entry replaces that track's playlist. Equivalent entries preserve playback across renders.

```tsx
<PixiSpine
  resource="character"
  atlas="characterAtlas"
  defaultMix={0.15}
  mixes={[{ from: 'walk', to: 'jump', duration: 0.1 }]}
  tracks={[
    { index: 0, animation: 'walk', loop: true },
    { index: 1, animation: 'jump', queue: [{ animation: null, mixDuration: 0.2 }] },
  ]}
  skins={['armour', 'helmet']}
  onAnimationEvent={(entry, event) => console.log(entry.animation?.name, event.data.name)}
/>
```

Use `paused` to stop advancing the clock, or pass a Pixi `ticker` to replace the canvas clock. Entry delays and mix durations are in seconds. A queued entry with `animation: null` mixes back to the setup pose. Animation callbacks receive native `TrackEntry` objects, which Spine can reuse after disposal.

Use `skin` and `skins` to select and layer skins. `attachments` maps slot names to attachment names or `null` to hide the attachment. `bones` maps bone names to positions in skeleton coordinates. To mount Pixi children that follow a native slot, import `PixiSpineSlot` from `@mcastiello/pixi-reactive-spine` and nest it under `PixiSpine`.

```tsx
<PixiSpine resource="character" atlas="characterAtlas" animation="walk" loop>
  <PixiSpineSlot slot="hand" followAttachmentTimeline followSlotColor>
    <PixiSprite texture="lantern" />
  </PixiSpineSlot>
</PixiSpine>
```

`ref`, `onReady`, and the descendant hook `useSpine()` expose the native `Spine` instance. Use the instance for runtime operations outside the declarative API. `skeletonScale`, `allowMissingRegions`, `darkTint`, `boundsProvider`, and `debug` configure parsing and rendering. Spine's Canvas renderer has limited support for slot objects, two-color tint, and blending. [Official Spine Pixi documentation](https://esotericsoftware.com/spine-pixi)

The CommonJS entry includes the [Spine Pixi](./LICENSE-spine-runtime) and [Spine Canvas](./LICENSE-spine-canvas) runtime notices.

## License

MIT © [mcastiello](https://github.com/mcastiello)
