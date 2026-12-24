![Pixi Reactive logo](./docs/public/static/assets/pixi-reactive.svg)
# pixi-reactive

[Read the documentation on GitHub Pages](https://mcastiello.github.io/pixi-reactive/)

> The `PixiReactive` library is a quick way to use all the features provided by [PIXI](http://pixijs.download/release/docs/index.html)
> inside a [React](https://reactjs.org/) virtual DOM. The ultimate goal is to encapsulate all the PIXI elements inside React Function Components that can be easily added to your project. As a matter of fact, in most use cases, you may never need to instantiate a PIXI object yourself. You won't need to load a renderer or worry about the animation loop, and the page resize. You just need to add a `PixiCanvas` to your component and start coding your game or animation.
>
> You will also be able to mix HTML content with PIXI objects... I mean, you may never need it, but it's there...

The packages target React 19 and PixiJS 8. The particle component keeps its emitter configuration and renders with PixiJS's native `ParticleContainer`. When upgrading from the unscoped packages, update your dependencies and imports to use the `@mcastiello` names below.

## Workspace

| Project | Purpose |
| --- | --- |
| [@mcastiello/pixi-reactive](packages/pixi-reactive/README.md) | Canvas, containers, sprites, graphics, textures, and filters |
| [@mcastiello/pixi-reactive-particles](packages/pixi-reactive-particles/README.md) | Particle emitters |
| [@mcastiello/pixi-reactive-spine](packages/pixi-reactive-spine/README.md) | Spine skeleton animations |
| [@mcastiello/pixi-reactive-tween](packages/pixi-reactive-tween/README.md) | Tween animations |
| [Documentation](docs/README.md) | Source and examples for the documentation site |

## Development

Use Node.js 24 and the pnpm version pinned in `package.json`.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm typecheck
pnpm lint
pnpm test
```

Run `pnpm build:docs` to build the site and its workspace dependencies. Run `pnpm test:docs` to test that build in Chromium. For browser setup and local preview, see the [docs README](docs/README.md).

Run `pnpm storybook` to explore the documentation examples independently. Run `pnpm build:storybook` and `pnpm test:storybook` to build and check those stories in Chromium.

Run `pnpm test:coverage` to check the workspace's unit coverage thresholds.

Run `pnpm changeset` when changing a published package. After a merge to `main`, the version workflow consumes pending changesets and pushes the package versions, changelogs, and lockfile to `main`. It dispatches the release workflow with the SHA of that version commit and its parent. The release builds and tests that commit, then publishes the changed packages to npm and creates their GitHub releases.

Create a `main-push` environment restricted to `main`. Set its `RELEASE_APP_CLIENT_ID` variable and `RELEASE_APP_PRIVATE_KEY` secret for a GitHub App installed on this repository with **Contents** read and write access. In the `main` branch ruleset, add the App to the bypass list with **Always allow** so it can push the version commit.

The first publication of each scoped package requires npm credentials with publish access to `@mcastiello`. The workflow accepts an `NPM_TOKEN` repository secret while npm allows direct token-based publishing. After the packages exist on npm, register `mcastiello/pixi-reactive` and `release.yml` as their trusted publisher and allow direct publishing. [npm trusted publishing setup](https://docs.npmjs.com/trusted-publishers/)

The documentation workflow deploys pushes to `main` to GitHub Pages. Set the Pages publishing source to **GitHub Actions** in the repository settings.
