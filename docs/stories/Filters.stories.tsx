import type { Meta, StoryObj } from '@storybook/react-vite';
import { AlphaFilterExample } from '../src/views/pages/AlphaFilter';
import { BlurFilterExample } from '../src/views/pages/BlurFilter';
import { ColorMatrixFilterExample } from '../src/views/pages/ColorMatrixFilter';
import { FXAAFilterExample } from '../src/views/pages/FXAAFilter';
import { NoiseFilterExample } from '../src/views/pages/NoiseFilter';

const meta = { title: 'Filters' } satisfies Meta;
export default meta;

type Story = StoryObj<{ enabled?: boolean }>;

export const AlphaFilter: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that fades the opacity of a moving spaceship. */
  render: ({ enabled = true }) => <AlphaFilterExample enabled={enabled} />,
};

export const BlurFilter: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that blurs a spaceship as it crosses the canvas. */
  render: ({ enabled = true }) => <BlurFilterExample enabled={enabled} />,
};

export const ColorMatrixFilter: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that combines color effects on one moving sprite. */
  render: ({ enabled = true }) => <ColorMatrixFilterExample enabled={enabled} />,
};

export const FXAAFilter: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that applies antialiasing to the moving sprite. */
  render: ({ enabled = true }) => <FXAAFilterExample enabled={enabled} />,
};

export const NoiseFilter: Story = {
  /** Reuses the documentation example that adds noise to a moving spaceship. */
  render: () => <NoiseFilterExample />,
};
