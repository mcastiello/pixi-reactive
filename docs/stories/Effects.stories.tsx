import type { Meta, StoryObj } from '@storybook/react-vite';
import { BlackAndWhiteEffectExample } from '../src/views/pages/BlackAndWhiteEffect';
import { BrightnessEffectExample } from '../src/views/pages/BrightnessEffect';
import { BrowniEffectExample } from '../src/views/pages/BrowniEffect';
import { ColorToneEffectExample } from '../src/views/pages/ColorToneEffect';
import { ContrastEffectExample } from '../src/views/pages/ContrastEffect';
import { DesaturateEffectExample } from '../src/views/pages/DesaturateEffect';
import { GreyScaleEffectExample } from '../src/views/pages/GreyScaleEffect';
import { HueEffectExample } from '../src/views/pages/HueEffect';
import { KodachromeEffectExample } from '../src/views/pages/KodachromeEffect';
import { LsdEffectExample } from '../src/views/pages/LsdEffect';
import { NegativeEffectExample } from '../src/views/pages/NegativeEffect';
import { NightEffectExample } from '../src/views/pages/NightEffect';
import { PolaroidEffectExample } from '../src/views/pages/PolaroidEffect';
import { PredatorEffectExample } from '../src/views/pages/PredatorEffect';
import { SaturateEffectExample } from '../src/views/pages/SaturateEffect';
import { SepiaEffectExample } from '../src/views/pages/SepiaEffect';
import { TechnicolorEffectExample } from '../src/views/pages/TechnicolorEffect';
import { ToBGREffectExample } from '../src/views/pages/ToBGREffect';
import { VintageEffectExample } from '../src/views/pages/VintageEffect';

const meta = { title: 'Effects' } satisfies Meta;
export default meta;

type Story = StoryObj<{ enabled?: boolean }>;

export const BlackAndWhiteEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies a monochrome color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <BlackAndWhiteEffectExample enabled={enabled} />,
};

export const BrightnessEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that adjusts the brightness of a moving spaceship. */
  render: ({ enabled = true }) => <BrightnessEffectExample enabled={enabled} />,
};

export const BrowniEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the Browni color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <BrowniEffectExample enabled={enabled} />,
};

export const ColorToneEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that remaps the highlights and shadows of a moving spaceship. */
  render: ({ enabled = true }) => <ColorToneEffectExample enabled={enabled} />,
};

export const ContrastEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that changes contrast on a moving spaceship. */
  render: ({ enabled = true }) => <ContrastEffectExample enabled={enabled} />,
};

export const DesaturateEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that removes color saturation from a moving spaceship. */
  render: ({ enabled = true }) => <DesaturateEffectExample enabled={enabled} />,
};

export const GreyScaleEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that converts a moving spaceship to greyscale. */
  render: ({ enabled = true }) => <GreyScaleEffectExample enabled={enabled} />,
};

export const HueEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that rotates the hue of a moving spaceship over time. */
  render: ({ enabled = true }) => <HueEffectExample enabled={enabled} />,
};

export const KodachromeEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the Kodachrome color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <KodachromeEffectExample enabled={enabled} />,
};

export const LsdEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the LSD color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <LsdEffectExample enabled={enabled} />,
};

export const NegativeEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that inverts the colors of a moving spaceship. */
  render: ({ enabled = true }) => <NegativeEffectExample enabled={enabled} />,
};

export const NightEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the night color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <NightEffectExample enabled={enabled} />,
};

export const PolaroidEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the Polaroid color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <PolaroidEffectExample enabled={enabled} />,
};

export const PredatorEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the Predator color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <PredatorEffectExample enabled={enabled} />,
};

export const SaturateEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that adjusts the saturation of a moving spaceship. */
  render: ({ enabled = true }) => <SaturateEffectExample enabled={enabled} />,
};

export const SepiaEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies a sepia color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <SepiaEffectExample enabled={enabled} />,
};

export const TechnicolorEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the Technicolor color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <TechnicolorEffectExample enabled={enabled} />,
};

export const ToBGREffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that swaps the red and blue channels on a moving spaceship. */
  render: ({ enabled = true }) => <ToBGREffectExample enabled={enabled} />,
};

export const VintageEffect: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies the vintage color matrix to a moving spaceship. */
  render: ({ enabled = true }) => <VintageEffectExample enabled={enabled} />,
};
