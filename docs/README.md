# Pixi Reactive documentation

Read the [online documentation](https://mcastiello.github.io/pixi-reactive/) for the API reference and interactive canvas examples.

From the monorepo root, install the workspace and build the libraries used by the site.

```sh
pnpm install
pnpm build:packages
pnpm --filter @mcastiello/pixi-reactive-docs start
```

Open `http://localhost:5173/pixi-reactive/`. The demos use the libraries built from this workspace.

Build and preview the GitHub Pages site.

```sh
pnpm build:docs
pnpm --filter @mcastiello/pixi-reactive-docs preview
```

The build outputs `docs/dist`. Run the built-site checks with Chromium.

```sh
pnpm --filter @mcastiello/pixi-reactive-docs exec playwright install chromium
pnpm --filter @mcastiello/pixi-reactive-docs test:browser
```

## Storybook

Start the example catalog after building the packages. The stories render the same canvas examples as the documentation.

```sh
pnpm build:packages
pnpm --filter @mcastiello/pixi-reactive-docs storybook
```

Open `http://localhost:6006`. Build the standalone catalog and check its stories with Chromium.

```sh
pnpm --filter @mcastiello/pixi-reactive-docs build:storybook
pnpm --filter @mcastiello/pixi-reactive-docs test:storybook
```
