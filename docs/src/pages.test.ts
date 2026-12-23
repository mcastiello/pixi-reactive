import { describe, expect, it } from 'vitest';
import { getBreadCrumbs, getComponentUrl, getPageChildren, loadRoutes, Pages } from './pages';

/** Groups the documentation route and navigation tests. */
describe('documentation navigation', () => {
  /** Checks breadcrumb order and preserves the published hash routes. */
  it('keeps the existing nested hash routes', async () => {
    await expect(getBreadCrumbs(Pages.PixiCanvas)).resolves.toEqual([Pages.Index, Pages.Components, Pages.PixiCanvas]);
    await expect(getComponentUrl(Pages.PixiCanvas)).resolves.toBe('/index/components/pixicanvas/');
    await expect(getComponentUrl(Pages.UseTweenAnimation)).resolves.toBe('/index/hooks/usetweenanimation/');
  });

  /** Checks the ordering of section links and an empty leaf index. */
  it('lists immediate sections alphabetically', async () => {
    await expect(getPageChildren(Pages.Index)).resolves.toEqual([
      Pages.Components, Pages.Contexts, Pages.Effects, Pages.Filters, Pages.Graphics, Pages.Hooks, Pages.Types,
    ]);
    await expect(getPageChildren(Pages.PixiCanvas)).resolves.toEqual([]);
  });

  /** Checks that every page has a distinct route and lazy loader. */
  it('has a unique route and lazy component for every documentation page', async () => {
    const routes = await loadRoutes();
    expect(routes.map(/** Extracts page names to check the full route registry. */ (route) => route.name)).toEqual(Object.values(Pages));
    expect(new Set(routes.map(/** Extracts route paths to check that each is unique. */ (route) => route.path)).size).toBe(routes.length);
    expect(routes.every(/** Checks the lazy component loader exists on each route. */ (route) => typeof route.asyncComponent === 'function')).toBe(true);
  });
});
