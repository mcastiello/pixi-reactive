---
"pixi-reactive": major
"pixi-reactive-spine": minor
---

`PixiDisplayObject` now preserves externally supplied objects and their native listeners. Set `destroyOnUnmount` to transfer ownership to the wrapper. Support replacing the mounted object and redraw the scene when invalidated while paused. Fix Spine redraws, track changes, idle pose changes, and CommonJS attachment compatibility. Expose Spine playback controls, events, slots, rig options, and access to the native instance.
