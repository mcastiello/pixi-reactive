import type { Meta, StoryObj } from '@storybook/react-vite';
import { PixiAnimatedSpriteExample, PixiAnimatedSpriteColorsExample } from '../src/views/pages/PixiAnimatedSprite';
import { PixiCanvasExample } from '../src/views/pages/PixiCanvas';
import { PixiContainerExample } from '../src/views/pages/PixiContainer';
import { PixiGraphicsExample, CustomPathExample } from '../src/views/pages/PixiGraphics';
import { PixiHtmlContainerExample } from '../src/views/pages/PixiHtmlContainer';
import { PixiMaskExample } from '../src/views/pages/PixiMask';
import { PixiParticlesExample } from '../src/views/pages/PixiParticles';
import { PixiRenderTextureExample } from '../src/views/pages/PixiRenderTexture';
import { PixiSpineExample } from '../src/views/pages/PixiSpine';
import { PixiSpriteExample, PixiClickSpriteExample } from '../src/views/pages/PixiSprite';
import { PixiTextExample, PixiScrollingTextExample, PixiAnimatedTextExample } from '../src/views/pages/PixiText';
import { PixiTextureExample } from '../src/views/pages/PixiTexture';
import { PixiTilingSpriteExample } from '../src/views/pages/PixiTilingSprite';
import { PixiTweenExample } from '../src/views/pages/PixiTween';

const meta = { title: 'Components' } satisfies Meta;
export default meta;

type Story = StoryObj<{ enabled?: boolean }>;

export const PixiAnimatedSprite: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that advances the coin animation loaded from a sprite sheet. */
  render: () => <PixiAnimatedSpriteExample />,
};

export const PixiAnimatedSpriteColors: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that cycles through separate color textures as frames. */
  render: () => <PixiAnimatedSpriteColorsExample />,
};

export const PixiCanvas: Story = {
  /** Reuses the documentation example that renders a parallax starfield and a bobbing spaceship. */
  render: () => <PixiCanvasExample />,
};

export const PixiContainer: Story = {
  /** Reuses the documentation example that groups a set of objects under one transform. */
  render: () => <PixiContainerExample />,
};

export const PixiGraphics: Story = {
  parameters: { canvasHeight: 600 },
  /** Reuses the documentation example that draws several shapes and styled paths in one graphics object. */
  render: () => <PixiGraphicsExample />,
};

export const CustomPath: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that joins straight and curved segments into a stroked path. */
  render: () => <CustomPathExample />,
};

export const PixiHtmlContainer: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that positions HTML content alongside moving Pixi objects. */
  render: () => <PixiHtmlContainerExample />,
};

export const PixiMask: Story = {
  parameters: { canvasHeight: 150 },
  args: { enabled: true },
  /** Reuses the documentation example that clips a scrolling graphic to a toggleable mask. */
  render: ({ enabled = true }) => <PixiMaskExample enabled={enabled} />,
};

export const PixiParticles: Story = {
  /** Reuses the documentation example that renders a spaceship thruster using the example emitter configuration. */
  render: () => <PixiParticlesExample />,
};

export const PixiRenderTexture: Story = {
  /** Reuses the documentation example that draws graphics into a texture that moves with a sprite. */
  render: () => <PixiRenderTextureExample />,
};

export const PixiSpine: Story = {
  /** Reuses the interactive Beacon rig and its animation controls. */
  render: () => <PixiSpineExample />,
};

export const PixiSprite: Story = {
  /** Reuses the documentation example that places sprites from a loaded atlas and a standalone image. */
  render: () => <PixiSpriteExample />,
};

export const PixiClickSprite: Story = {
  /** Reuses the documentation example that toggles the spaceship engine and particle trail on click. */
  render: () => <PixiClickSpriteExample />,
};

export const PixiText: Story = {
  parameters: { canvasHeight: 100 },
  /** Reuses the documentation example that draws Pixi text with a configured style. */
  render: () => <PixiTextExample />,
};

export const PixiScrollingText: Story = {
  parameters: { canvasHeight: 100 },
  /** Reuses the documentation example that scrolls text across the canvas. */
  render: () => <PixiScrollingTextExample />,
};

export const PixiAnimatedText: Story = {
  parameters: { canvasHeight: 100 },
  /** Reuses the documentation example that uses text textures as animation frames. */
  render: () => <PixiAnimatedTextExample />,
};

export const PixiTexture: Story = {
  parameters: { canvasHeight: 150 },
  /** Reuses the documentation example that loads textures and attaches them to their parent sprites. */
  render: () => <PixiTextureExample />,
};

export const PixiTilingSprite: Story = {
  /** Reuses the documentation example that scrolls multiple repeating layers at different speeds. */
  render: () => <PixiTilingSpriteExample />,
};

export const PixiTween: Story = {
  /** Reuses the documentation example that loops position, rotation, and hue tweens on a generated texture. */
  render: () => <PixiTweenExample />,
};
