// @vitest-environment jsdom
import React from 'react';
import { afterEach, expect, it, vi } from 'vitest';
import { act, render } from '../../packages/pixi-reactive/test/render';
import { getComponentUrl, loadRoutes, Pages } from '../src/pages';
import CodeViewer from '../src/views/CodeViewer';
import ComponentLink from '../src/views/ComponentLink';
import Docs from '../src/Docs';
import EnumeratorList from '../src/views/EnumeratorList';
import PageIndex from '../src/views/PageIndex';
import PropsTable from '../src/views/PropsTable';
import SideBar from '../src/views/SideBar';

const framework = vi.hoisted(/** Provides one mutable device and router fixture for all navigation tests. */ () => ({
  device: { desktop: true },
  navigate: vi.fn(),
  empty: vi.fn(),
}));

vi.mock('framework7', /** Supplies the device flag used by the documentation layout. */ () => ({ default: { device: framework.device } }));
vi.mock('framework7-react', /** Provides DOM substitutes for Framework7 elements used by the documentation views. */ async () => {
  const { forwardRef, useImperativeHandle } = await import('react');
  type Content = { children?: React.ReactNode };
  /** Keeps content from Framework7 layouts available to the tests. */
  const Block = ({ children }: Content) => <div>{children}</div>;

  return {
    AccordionContent: Block,
    Block,
    /** Exposes the icon name for assertions without loading its font. */
    Icon: ({ f7 }: { f7: string }) => <span>{f7}</span>,
    /** Retains the link destination and the control's accessible name. */
    Link: ({ children, href, iconF7, onClick, target, text }: Content & {
      href?: string; iconF7?: string; onClick?: React.MouseEventHandler<HTMLAnchorElement>; target?: string; text?: string;
    }) => (
      <a href={href} aria-label={iconF7} onClick={onClick} target={target}>{text}{children}</a>
    ),
    List: Block,
    /** Renders the link and nested entries of a sidebar section. */
    ListItem: ({ children, link, title }: Content & { link: string; title: string }) => (
      <div><a href={link}>{title}</a>{children}</div>
    ),
    Navbar: Block,
    NavLeft: Block,
    NavRight: Block,
    NavTitle: Block,
    Page: Block,
    /** Exposes whether the mobile navigation panel is open. */
    Panel: ({ children, opened, onPanelClosed }: Content & { opened: boolean; onPanelClosed: () => void }) => (
      <aside data-open={opened}>
        {children}
        <button type="button" onClick={onPanelClosed}>Close navigation</button>
      </aside>
    ),
    /** Represents a Framework7 toggle with a native checkbox. */
    Toggle: ({ defaultChecked, onChange }: { defaultChecked?: boolean; onChange?: () => void }) => (
      <input type="checkbox" defaultChecked={defaultChecked} onChange={onChange} />
    ),
    /** Supplies the router and DOM methods that the docs view calls through its ref. */
    View: forwardRef<{ f7View: unknown }, Content & { main?: boolean }>(({ children, main }, ref) => {
      useImperativeHandle(ref, /** Exposes the Framework7 view shape that the content component reads from its ref. */ () => ({
        f7View: { router: { navigate: framework.navigate }, $el: { empty: framework.empty } },
      }), []);
      return <div data-main={main}>{children}</div>;
    }),
  };
});

vi.mock('react-syntax-highlighter', /** Substitutes a plain code preview for the syntax highlighter. */ () => ({
  /** Renders the code text while avoiding the syntax tokenization dependency in these unit tests. */
  PrismLight: Object.assign(({ children }: { children: string }) => <pre>{children}</pre>, {
    registerLanguage: vi.fn(),
  }),
}));
vi.mock('react-syntax-highlighter/dist/esm/languages/prism/tsx', /** Supplies a stub grammar because these tests assert source text. */ () => ({ default: {} }));
vi.mock('react-syntax-highlighter/dist/esm/styles/prism', /** Supplies a stub theme for the code preview. */ () => ({ darcula: {} }));
vi.mock('@mcastiello/pixi-reactive', /** Uses the deterministic renderer and real shared scene contexts. */ async () => (await import('./scenes')).sceneLibrary);
vi.mock('@mcastiello/pixi-reactive-particles', /** Exposes particle configuration as scene props without starting GPU rendering. */ async () => ({ PixiParticles: (await import('./scenes')).sceneNode('PixiParticles') }));
vi.mock('@mcastiello/pixi-reactive-spine', /** Represents the rig in docs tests that run without loaded atlas textures. */ async () => ({ PixiSpine: (await import('./scenes')).sceneNode('PixiSpine') }));
vi.mock('@mcastiello/pixi-reactive-tween', /** Keeps tween hooks available while substituting the declarative tween element. */ async () => ({
  ...(await import('../../packages/pixi-reactive-tween/src')),
  PixiTween: (await import('./scenes')).sceneNode('PixiTween'),
}));

afterEach(/** Restores globals and navigation state between tests. */ () => {
  window.history.replaceState(null, '', '/');
  window.onpopstate = null;
  framework.device.desktop = true;
  vi.unstubAllGlobals();
});

/** Checks sidebar links and switches the visible index to another section. */
it('links reference index entries and sidebar sections to the documented URLs', async () => {
  const { host: sidebar } = render(<SideBar page={Pages.Index} />);
  const view = render(<PageIndex page={Pages.Graphics} />);

  await act(/** Flushes asynchronous link construction. */ async () => {});

  expect(sidebar.querySelector('a[href="#/index/components/"]')?.textContent).toContain('Components');
  expect(sidebar.querySelector('a[href="#/index/components/pixicanvas/"]')?.textContent).toContain('PixiCanvas');
  expect(view.host.textContent).toContain('All Graphics');
  expect(view.host.querySelector('a[href="#/index/graphics/circle/"]')?.textContent).toBe('Circle');

  view.update(<PageIndex page={Pages.Filters} showTitle={false} />);
  await act(/** Waits for the new index entries. */ async () => {});
  expect(view.host.textContent).not.toContain('All Filters');
  expect(view.host.querySelector('a[href="#/index/filters/alphafilter/"]')?.textContent).toBe('AlphaFilter');
});

/** Verifies the rendering of required flags, types, and inline code. */
it('formats prop rows, including reference links and inline source', async () => {
  const { host } = render(<PropsTable props={[
    ['blendMode', true, 'BlendModes', 'NORMAL', 'Uses `NORMAL` unless configured.'],
    ['visible', false, 'boolean', 'true', 'Controls visibility.'],
  ]} />);

  await act(/** Waits for props table reference links. */ async () => {});

  const [blend, visible] = host.querySelectorAll<HTMLTableRowElement>('tbody tr');
  expect(blend.cells[1].textContent).toBe('checkmark_alt');
  expect(blend.cells[2].querySelector('a')?.getAttribute('href')).toBe('#/index/types/blendmodes/');
  expect(blend.cells[4].querySelector('code')?.textContent).toBe('NORMAL');
  expect(visible.cells[1].textContent).toBe('');
  expect(visible.cells[2].textContent).toBe('boolean');
});

/** Checks generated enum code and links between reference pages. */
it('links to component pages and lists the named members of numeric enums', async () => {
  const { host } = render(<>
    <ComponentLink page={Pages.PixiCanvas} />
    <EnumeratorList name="Example" enumerator={{ 3: 'Visible', Visible: 3 }} src="/reference" />
  </>);

  await act(/** Waits for enum generation and link resolution. */ async () => {});

  expect(host.querySelector('a[href="#/index/components/pixicanvas/"]')?.textContent).toBe('PixiCanvas');
  expect(host.querySelector('a[href="/reference"]')?.getAttribute('target')).toBe('_blank');
  expect(host.querySelector('pre')?.textContent).toContain("import { Example } from '@mcastiello/pixi-reactive';");
  expect(host.querySelector('pre')?.textContent).toContain('const visible = Example.Visible; // 3');
  expect(host.querySelector('pre')?.textContent).not.toContain('Example.3');
});

/** Verifies both CodeViewer input modes. */
it('displays inline source and loads examples from the requested asset', async () => {
  const fetchExample = vi.fn(/** Returns a source fixture from the requested example path. */ async () => new Response('const loaded = true;'));
  vi.stubGlobal('fetch', fetchExample);
  const view = render(<CodeViewer>const inline = true;</CodeViewer>);

  expect(view.host.querySelector('pre')?.textContent).toBe('const inline = true;');

  view.update(<CodeViewer src="./static/examples/PixiCanvasExample.tsx" />);
  await act(/** Waits for fetch and the resulting render. */ async () => {});
  expect(fetchExample).toHaveBeenCalledWith('./static/examples/PixiCanvasExample.tsx');
  expect(view.host.querySelector('pre')?.textContent).toBe('const loaded = true;');
});

const routes = await loadRoutes();

/** Serves the shipped source snippets in jsdom and rejects missing example paths. */
function serveSnippets() {
  const snippets = import.meta.glob('../public/static/{examples,assets}/*.{tsx,json}', { query: '?raw', import: 'default' });
  const fetchExample = vi.fn(/** Reads the exact checked-in snippet requested by the view. */ async (url: string) => {
    const loadSnippet = snippets[`../public/${url.replace(/^\.\//, '')}`];
    if (!loadSnippet) throw new Error(`Missing example source: ${url}`);
    return new Response(await loadSnippet() as string);
  });
  vi.stubGlobal('fetch', fetchExample);
  return fetchExample;
}

/** Loads a registered docs page and renders it with the local snippet server. */
async function showPage(name: Pages) {
  const route = routes.find(/** Finds the requested page by registry name. */ (entry) => entry.name === name)!;
  const { default: Page } = await route.asyncComponent();
  const fetchExample = serveSnippets();
  const view = render(<Page />);
  await act(/** Flushes the route's initial effects. */ async () => {});
  return { ...view, fetchExample };
}

/** Checks each route's title, example asset, and first animation and toggle updates. */
it.each(Object.values(Pages))('%s renders its reference or example', async (name) => {
  const { advanceScenes } = await import('./scenes');
  const { host, fetchExample } = await showPage(name);
  if (name === Pages.Index) {
    expect(host.textContent).toContain('Installation');
  } else {
    const title = name === Pages.LoadResourceType ? 'TextureContext' : name;
    expect(host.textContent?.toLowerCase()).toContain(title.toLowerCase());
  }

  act(/** Runs the first animation frame. */ () => advanceScenes(host));
  for (const toggle of host.querySelectorAll<HTMLInputElement>('input[type=checkbox]')) {
    const checked = toggle.checked;
    act(/** Toggles the option provided by the demo. */ () => toggle.click());
    expect(toggle.checked).toBe(!checked);
  }
  act(/** Advances after the changed configuration. */ () => advanceScenes(host));

  if (host.querySelector('[data-scene="PixiCanvas"]')) {
    expect(fetchExample).toHaveBeenCalled();
    await vi.waitFor(/** Waits for the example source to reach the code pane. */ () => expect(host.querySelector('pre')?.textContent).toMatch(/\b(import|const)\b/));
  }
});

/** Checks the package import shown in each tween enum's generated example. */
it.each([Pages.Easing, Pages.TweenDirection, Pages.TweenState])('%s shows the tween package import', async (name) => {
  const { host } = await showPage(name);
  expect(host.querySelector('pre')?.textContent).toContain(`import { ${name} } from '@mcastiello/pixi-reactive-tween';`);
});

/** Checks motion and particle creation when the thruster is enabled and disabled. */
it('starts and stops the thruster and advances the background only while it is active', async () => {
  const { advanceScenes, getSceneProps } = await import('./scenes');
  const { host } = await showPage(Pages.PixiSprite);
  const canvas = host.querySelectorAll('[data-scene="PixiCanvas"]')[1];
  const ship = canvas.querySelector<HTMLElement>('[data-scene="PixiSprite"]')!;
  const galaxy = canvas.querySelector('[data-scene="PixiTilingSprite"]')!;

  act(/** Advances the scene with the engine off. */ () => advanceScenes(host));
  expect(getSceneProps(galaxy)).toMatchObject({ tileX: 0 });
  act(/** Activates the engine through its displayed sprite. */ () => ship.click());
  expect(canvas.querySelector('[data-scene="PixiParticles"]')).not.toBeNull();
  act(/** Advances with the engine running. */ () => advanceScenes(host));
  expect(getSceneProps(galaxy)).toMatchObject({ tileX: -1 });
  act(/** Disables the engine through the same sprite. */ () => ship.click());
  act(/** Advances with the engine disabled again. */ () => advanceScenes(host));
  expect(getSceneProps(galaxy)).toMatchObject({ tileX: -1 });
  expect(canvas.querySelector('[data-scene="PixiParticles"]')).toBeNull();
});

/** Exercises the dashboard controls and the speed context they update. */
it('changes animation speed and pauses and resumes through the demo controls', async () => {
  const { host } = await showPage(Pages.SpeedContext);
  /** Clicks one of the speed controls by its icon name. */
  const click = (name: string) => act(
    /** Dispatches the click to the requested control. */
    () => host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!.click(),
  );
  click('forward_fill');
  expect(host.textContent).toContain('Speed: 2');
  click('backward_fill');
  expect(host.textContent).toContain('Speed: 1');
  click('playpause_fill');
  expect(host.textContent).toContain('Speed: 0');
  click('playpause_fill');
  expect(host.textContent).toContain('Speed: 1');
});

/** Exercises idle, drawing, release, and clear behavior in the custom path demo. */
it('draws consecutive points while the pointer is held and clears the resulting path', async () => {
  const { getSceneProps } = await import('./scenes');
  const { host } = await showPage(Pages.Path);
  const canvas = host.querySelectorAll('[data-scene="PixiCanvas"]')[1];
  const { onInteractionUpdate } = getSceneProps<{
    onInteractionUpdate: (pointer: { x: number; y: number; over: boolean; selected: boolean }) => void;
  }>(canvas);
  /** Moves the simulated pointer while keeping the drawing on one horizontal line. */
  const move = (x: number, selected: boolean, over = true) => act(
    /** Submits the pointer event inside React's test update boundary. */
    () => onInteractionUpdate({ x, y: 30, over, selected }),
  );
  move(10, false);
  expect(canvas.querySelector('[data-scene="Point"]')).toBeNull();
  move(10, true);
  move(25, true);
  move(40, false, false);
  expect([...canvas.querySelectorAll('[data-scene="Point"]')].map(/** Reads the coordinates submitted to each displayed point. */ (point) => getSceneProps(point))).toEqual([
    expect.objectContaining({ x: 10, y: 30 }),
    expect.objectContaining({ x: 25, y: 30 }),
  ]);
  act(/** Clears the recorded points with the demo button. */ () => canvas.querySelector<HTMLElement>('[aria-label="clear"]')!.click());
  expect(canvas.querySelector('[data-scene="Point"]')).toBeNull();
});

/** Checks that the homepage links reach the expected nested reference. */
it('keeps reference URLs rooted at the existing documentation hash', async () => {
  const { host } = await showPage(Pages.Index);
  const url = await getComponentUrl(Pages.PixiCanvas);
  expect(host.querySelector(`a[href="#${url}"]`)?.textContent).toBe('PixiCanvas');
});

/** Verifies the ship's position before and after the pointer leaves either scene. */
it.each([Pages.PointerContext, Pages.RenderingContext])('%s follows the pointer and centers the ship when it leaves', async (name) => {
  const { getSceneProps, updateScenePointer } = await import('./scenes');
  const { host } = await showPage(name);
  const canvas = host.querySelector('[data-scene="PixiCanvas"]')!;
  const ship = canvas.querySelector('[data-scene="PixiSprite"]')!;

  act(/** Moves the pointer inside the scene. */ () => updateScenePointer(canvas, { x: 120, y: 80, over: true, selected: false }));
  expect(getSceneProps(ship)).toMatchObject({ x: 120, y: 80, alignX: undefined, alignY: undefined });
  act(/** Marks the pointer as outside without changing its last coordinates. */ () => updateScenePointer(canvas, { x: 120, y: 80, over: false, selected: false }));
  expect(getSceneProps(ship)).toMatchObject({ x: 0, y: 0, alignX: 0.5, alignY: 0.5 });
});

/** Verifies held arrow keys update the configured axis and released keys stop motion. */
it('moves the example ship along both axes and stops when the key is released', async () => {
  const { advanceScenes, getSceneProps } = await import('./scenes');
  const { host } = await showPage(Pages.UseKeyboard);
  const ship = host.querySelector('[data-scene="PixiSprite"]')!;

  for (const [key, axis, distance] of [
    ['ArrowLeft', 'x', -2], ['ArrowUp', 'y', -2], ['ArrowRight', 'x', 2], ['ArrowDown', 'y', 2],
  ] as const) {
    const position = getSceneProps<{ x: number; y: number }>(ship)[axis];
    act(/** Starts tracking the requested arrow key. */ () => window.dispatchEvent(new KeyboardEvent('keydown', { key })));
    act(/** Advances while the key is held. */ () => advanceScenes(host));
    act(/** Releases the arrow key. */ () => window.dispatchEvent(new KeyboardEvent('keyup', { key })));
    act(/** Confirms the next frame leaves the ship still. */ () => advanceScenes(host));
    expect(getSceneProps(ship)).toMatchObject({ [axis]: position + distance });
  }
});

/** Checks both endpoints of the homepage scene's vertical movement. */
it('reverses the homepage animation when the ship reaches each end of its path', async () => {
  const { advanceScenes, getSceneProps } = await import('./scenes');
  const { host } = await showPage(Pages.Index);
  const ship = host.querySelector('[data-scene="PixiSprite"]')!;
  /** Batches frames so a full round trip can be checked without rendering each frame individually. */
  const advance = (frames: number) => act(/** Advances the requested number of deterministic frames. */ () => {
    for (let frame = 0; frame < frames; frame++) advanceScenes(host);
  });

  advance(180);
  expect(getSceneProps(ship)).toMatchObject({ y: 240 });
  advance(360);
  expect(getSceneProps(ship)).toMatchObject({ y: 60 });
  advance(1);
  expect(getSceneProps(ship)).toMatchObject({ y: 60.5 });
});

/** Exercises a deep link and browser history in desktop mode. */
it('opens a desktop deep link and updates breadcrumbs and navigation when going back', async () => {
  window.history.replaceState(null, '', '#/index/components/pixicanvas/');
  const { host } = render(<Docs routes={routes} />);

  await act(/** Flushes the initial route and breadcrumb effects. */ async () => {});
  expect(host.querySelector('a[aria-label="bars"]')).toBeNull();
  expect(framework.empty).toHaveBeenCalled();
  expect(framework.navigate).toHaveBeenLastCalledWith('/index/components/pixicanvas/');
  expect(host.querySelector('[data-main="true"]')?.parentElement?.textContent).toContain('Components');

  window.history.replaceState(null, '', '#/index/graphics/');
  await act(/** Dispatches the browser navigation event to the docs shell. */ async () => { window.dispatchEvent(new PopStateEvent('popstate')); });
  expect(framework.navigate).toHaveBeenLastCalledWith('/index/graphics/');
  expect(host.querySelector('[data-main="true"]')?.parentElement?.textContent).toContain('Graphics');
});

/** Checks the mobile overlay opens from the header and can be dismissed. */
it('opens and dismisses the mobile navigation panel', async () => {
  framework.device.desktop = false;
  const { host } = render(<Docs routes={routes} />);
  const panel = host.querySelector('aside')!;

  await act(/** Waits for the sidebar links to resolve. */ async () => {});
  expect(panel.getAttribute('data-open')).toBe('false');
  act(/** Opens the mobile view's navigation control. */ () => host.querySelector<HTMLElement>('a[aria-label="bars"]')!.click());
  expect(panel.getAttribute('data-open')).toBe('true');

  expect(panel.querySelector('a[href="#/index/components/pixicanvas/"]')?.textContent).toBe('PixiCanvas');
  act(/** Dismisses the navigation panel. */ () => panel.querySelector('button')!.click());
  expect(panel.getAttribute('data-open')).toBe('false');
});
