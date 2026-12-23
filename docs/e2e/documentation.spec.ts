import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { breadcrumbMap, getComponentUrl, Pages } from '../src/pages';

const routesWithCanvases = [Pages.Index, ...breadcrumbMap.keys()].flatMap(/** Selects the routes with live canvas examples and reads their display titles. */ (page) => {
  const source = readFileSync(new URL(`../src/views/pages/${page}.tsx`, import.meta.url), 'utf8');
  if (!/<PixiCanvas(?:Example)?\b/.test(source)) return [];
  return [{ name: page, title: source.match(/<StyledTitle>([^<]+)<\/StyledTitle>/)?.[1] ?? 'Installation' }];
});

for (const { name, title } of routesWithCanvases) {
  /** Checks the published route, its canvas backing size, and local resource loading. */
  test(`${name} renders its canvas demo`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', /** Records uncaught errors from the preview for the test assertion. */ (error) => errors.push(error.message));
    page.on('response', /** Records failed requests for assets served by the local preview. */ (response) => {
      if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/pixi-reactive/')) {
        errors.push(`${response.status()} ${response.url()}`);
      }
    });

    const route = await getComponentUrl(name);
    await page.goto(`./#${route}`);
    const content = page.locator('.view-main');
    await expect(content.getByText(title, { exact: true }).first()).toBeVisible();
    const canvases = content.locator('.pixi-root canvas');
    await expect(canvases.first()).toBeVisible();
    for (const canvas of await canvases.all()) {
      await expect.poll(
        /** Waits for the renderer to assign a nonempty backing buffer. */
        () => canvas.evaluate(
          /** Measures the canvas backing buffer in pixels. */
          (element: HTMLCanvasElement) => element.width * element.height,
        ),
      ).toBeGreaterThan(0);
    }
    await page.waitForLoadState('networkidle');
    expect(errors).toEqual([]);
  });
}

const animatedRoutes = [
  Pages.AlphaFilter,
  Pages.BrightnessEffect,
  Pages.Index,
  Pages.PixiAnimatedSprite,
  Pages.PixiParticles,
  Pages.PixiRenderTexture,
  Pages.PixiTilingSprite,
  Pages.PixiTween,
  Pages.UseAnimatedEffect,
  Pages.UseAnimatedProgress,
  Pages.UseTweenAnimation,
];

for (const name of animatedRoutes) {
  /** Checks that a settled animation produces visibly different canvas frames. */
  test(`${name} advances between rendered frames`, async ({ page }) => {
    const route = await getComponentUrl(name);
    await page.goto(`./#${route}`);
    const canvas = page.locator('#root canvas').first();
    await expect(canvas).toBeVisible();
    await page.waitForLoadState('networkidle');
    await canvas.scrollIntoViewIfNeeded();
    const firstFrame = await canvas.screenshot();
    await expect.poll(/** Compares the current output against the first settled frame. */ async () => (await canvas.screenshot()).equals(firstFrame)).toBe(false);
  });
}

/** Checks that the source snippet loads and links to the canvas reference. */
test('loads published example source and navigates to its reference', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('pre').first()).toContainText('const PixiCanvasExample');
  await page.locator('.view-main').getByRole('link', { name: 'PixiCanvas', exact: true }).first().click();
  await expect(page).toHaveURL(/#\/index\/components\/pixicanvas\/$/);
  await expect(page.getByText('Event Callbacks', { exact: true })).toBeVisible();
});

/** Checks pointer coordinates when the visible canvas and the event target have different origins. */
test('positions the spaceship at canvas-local coordinates through an HTML overlay', async ({ page }) => {
  const route = await getComponentUrl(Pages.PointerContext);
  await page.goto(`./#${route}`, { waitUntil: 'networkidle' });
  const canvas = page.locator('.view-main .pixi-root canvas');
  await canvas.scrollIntoViewIfNeeded();
  const bounds = await canvas.boundingBox();
  if (!bounds) throw new Error('The pointer demo canvas was not visible.');

  const position = { x: bounds.x + 60, y: bounds.y + 120 };
  const clip = { x: position.x - 8, y: position.y - 8, width: 16, height: 16 };
  /** Samples the area where the ship should align with the pointer. */
  const sample = () => page.screenshot({ clip });
  const parked = await sample();

  await page.mouse.move(position.x, position.y);
  await expect.poll(/** Waits for the ship to enter the sampled canvas area. */ async () => (await sample()).equals(parked)).toBe(false);
  const hovered = await sample();

  await page.mouse.move(0, 0);
  await expect.poll(/** Waits for the ship to return to the center of the canvas. */ async () => (await sample()).equals(parked)).toBe(true);

  await canvas.evaluate(/** Adds a transparent nested target with a different origin from the canvas. */ (element) => {
    const overlay = document.createElement('div');
    overlay.style.cssText = 'position: absolute; left: 36px; top: 96px; width: 48px; height: 48px; z-index: 1;';
    const target = document.createElement('span');
    target.dataset.testid = 'pointer-overlay-target';
    target.style.cssText = 'position: absolute; inset: 12px;';
    overlay.append(target);
    element.closest('.pixi-root')?.append(overlay);
  });
  await page.getByTestId('pointer-overlay-target').hover();
  await expect.poll(/** Verifies that changing the event target leaves the rendered coordinates unchanged. */ async () => (await sample()).equals(hovered)).toBe(true);
});

/** Checks the interactive sprite starts moving and comes to rest after a second click. */
test('starts and stops the spaceship engine when the sprite is clicked', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', /** Records uncaught errors from the preview for the test assertion. */ (error) => errors.push(error.message));
  const route = await getComponentUrl(Pages.PixiSprite);
  await page.goto(`./#${route}`, { waitUntil: 'networkidle' });
  const canvas = page.locator('.view-main .pixi-root canvas').nth(1);
  await canvas.scrollIntoViewIfNeeded();
  const pausedFrame = await canvas.screenshot();
  const position = { x: 90, y: 170 };

  await canvas.click({ position });
  await expect.poll(/** Compares the animated frame with the paused scene. */ async () => (await canvas.screenshot()).equals(pausedFrame)).toBe(false);
  await canvas.click({ position });
  await expect.poll(/** Checks consecutive frames for equality after the engine stops. */ async () => (await canvas.screenshot()).equals(await canvas.screenshot())).toBe(true);
  expect(errors).toEqual([]);
});

/** Checks that Spine alone repaints the canvas after loading and after changing animations. */
test('animates the isolated Spine rig and switches its loop', async ({ page }) => {
  const route = await getComponentUrl(Pages.PixiSpine);
  await page.goto(`./#${route}`, { waitUntil: 'networkidle' });
  const canvas = page.locator('.view-main .pixi-root canvas');
  const hover = page.getByRole('button', { name: 'Hover', exact: true });
  const scan = page.getByRole('button', { name: 'Scan', exact: true });
  const pause = page.getByRole('button', { name: 'Pause', exact: true });
  await expect(canvas).toBeVisible();
  await expect(hover).toBeEnabled();
  await expect(hover).toHaveAttribute('aria-pressed', 'true');

  const firstFrame = await canvas.screenshot();
  await expect.poll(/** Waits for the rig to advance without any other animation. */ async () => {
    return (await canvas.screenshot()).equals(firstFrame);
  }).toBe(false);

  await scan.click();
  await expect(scan).toHaveAttribute('aria-pressed', 'true');
  await expect(hover).toHaveAttribute('aria-pressed', 'false');
  const scanFrame = await canvas.screenshot();
  await expect.poll(/** Waits for the newly selected loop to advance. */ async () => {
    return (await canvas.screenshot()).equals(scanFrame);
  }).toBe(false);

  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(/** Checks that pausing holds a single pose across samples. */ async () => {
    const pausedFrame = await canvas.screenshot();
    return (await canvas.screenshot()).equals(pausedFrame);
  }).toBe(true);

  const pausedFrame = await canvas.screenshot();
  await pause.click();
  await expect(pause).toHaveAttribute('aria-pressed', 'false');
  await expect.poll(/** Checks that resuming advances from the held pose. */ async () => {
    return (await canvas.screenshot()).equals(pausedFrame);
  }).toBe(false);
});
