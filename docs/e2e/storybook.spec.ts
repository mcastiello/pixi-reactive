import { expect, test } from '@playwright/test';

type StoryIndex = { entries: Record<string, { id: string; title: string; type: string }> };

for (const category of ['Components', 'Contexts', 'Effects', 'Filters', 'Graphics', 'Hooks', 'Types']) {
  /** Checks the story index and canvas output for one catalog section. */
  test(`renders the ${category.toLowerCase()} stories`, async ({ page, request }) => {
    test.setTimeout(60_000);
    const index = await request.get('./index.json');
    await expect(index).toBeOK();
    const { entries } = await index.json() as StoryIndex;
    const stories = Object.values(entries).filter(/** Selects story entries for the catalog section under test. */ (entry) => entry.type === 'story' && entry.title === category);
    expect(stories.length).toBeGreaterThan(0);

    const errors: string[] = [];
    page.on('pageerror', /** Records uncaught errors from the preview for the test assertion. */ (error) => errors.push(error.message));
    page.on('response', /** Records failed requests for assets served by the local preview. */ (response) => {
      if (response.status() >= 400 && new URL(response.url()).pathname.startsWith('/pixi-reactive/')) {
        errors.push(`${response.status()} ${response.url()}`);
      }
    });

    for (const story of stories) {
      await test.step(story.id, /** Opens one story and checks its canvas and local resource responses. */ async () => {
        await page.goto(`./iframe.html?id=${story.id}&viewMode=story`);
        const canvas = page.locator('#storybook-root .pixi-root canvas');
        await expect(canvas).toBeVisible();
        await expect.poll(
        /** Waits for the renderer to assign a nonempty backing buffer. */
        () => canvas.evaluate(
          /** Measures the canvas backing buffer in pixels. */
          (element: HTMLCanvasElement) => element.width * element.height,
        ),
      ).toBeGreaterThan(0);
        await page.waitForLoadState('networkidle');
        expect(errors).toEqual([]);
      });
    }
  });
}

/** Checks that the Storybook manager mounts the selected story in its preview. */
test('opens a canvas story from the Storybook manager', async ({ page }) => {
  await page.goto('./?path=/story/components--pixi-canvas');
  await expect(page.getByRole('link', { name: 'Pixi Canvas', exact: true })).toBeVisible();
  await expect(page.frameLocator('#storybook-preview-iframe').locator('.pixi-root canvas')).toBeVisible();
});

/** Exercises the Spine story and its shared animation controls inside the manager preview. */
test('plays the Beacon rig in Storybook', async ({ page }) => {
  await page.goto('./?path=/story/components--pixi-spine');
  const story = page.frameLocator('#storybook-preview-iframe');
  await expect(page.getByRole('link', { name: 'Pixi Spine', exact: true })).toBeVisible();
  const scan = story.getByRole('button', { name: 'Scan', exact: true });
  await scan.click();
  await expect(scan).toHaveAttribute('aria-pressed', 'true');
  await page.waitForLoadState('networkidle');
  const canvas = story.locator('.pixi-root canvas');
  const firstFrame = await canvas.screenshot();
  await expect.poll(/** Checks that the selected story animation continues to repaint. */ async () => {
    return (await canvas.screenshot()).equals(firstFrame);
  }).toBe(false);
});
