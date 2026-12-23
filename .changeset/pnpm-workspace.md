---
"pixi-reactive": patch
"pixi-reactive-particles": patch
"pixi-reactive-spine": patch
"pixi-reactive-tween": patch
---

Move Pixi Reactive and its extensions into one pnpm workspace. Update the build tooling and compatible dependencies while preserving the PixiJS 5 and React 17 APIs.

Release canvas renderers, texture listeners, and particle emitters on unmount. Initialize the Spine runtime for PixiJS 5 and use seconds for its frame updates. Dispatch tween loop and alternate callbacks.
