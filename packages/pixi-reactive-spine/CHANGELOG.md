# @mcastiello/pixi-reactive-spine

## 0.2.1

### Patch Changes

- 928b258: Publish Pixi Reactive and its add-ons under the `@mcastiello` npm scope. Update dependencies and imports to use the scoped package names.
- Updated dependencies [928b258]
  - @mcastiello/pixi-reactive@2.0.1

## 0.2.0

### Minor Changes

- 4e7653a: Require React 19 and PixiJS 8. Migrate the renderer, assets, graphics, and filters to PixiJS 8 while preserving the reactive scene API and documentation examples. Keep the existing particle configuration with PixiJS's native `ParticleContainer`. Use the official Spine PixiJS 8 runtime for Spine 4.3 exports.
- 4e7653a: `PixiDisplayObject` now preserves externally supplied objects and their native listeners. Set `destroyOnUnmount` to transfer ownership to the wrapper. Support replacing the mounted object and redraw the scene when invalidated while paused. Fix Spine redraws, track changes, idle pose changes, and CommonJS attachment compatibility. Expose Spine playback controls, events, slots, rig options, and access to the native instance.

### Patch Changes

- 4e7653a: Move Pixi Reactive and its extensions into one pnpm workspace. Update the build tooling and compatible dependencies while preserving the PixiJS 5 and React 17 APIs.
  
  Release canvas renderers, texture listeners, and particle emitters on unmount. Initialize the Spine runtime for PixiJS 5 and use seconds for its frame updates. Dispatch tween loop and alternate callbacks.
- Updated dependencies [4e7653a]
- Updated dependencies [4e7653a]
- Updated dependencies [4e7653a]
  - pixi-reactive@2.0.0
