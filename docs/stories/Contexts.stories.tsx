import type { Meta, StoryObj } from '@storybook/react-vite';
import { AnimationContextExample } from '../src/views/pages/AnimationContext';
import { ImpactContextExample } from '../src/views/pages/ImpactContext';
import { ParentContextExample } from '../src/views/pages/ParentContext';
import { PointerContextExample } from '../src/views/pages/PointerContext';
import { RenderingContextExample } from '../src/views/pages/RenderingContext';
import { SpeedContextExample } from '../src/views/pages/SpeedContext';

const meta = { title: 'Contexts' } satisfies Meta;
export default meta;

type Story = StoryObj<{ retina?: boolean }>;

export const AnimationContext: Story = {
  /** Reuses the documentation example that scrolls parallax layers and reports frame-rate statistics. */
  render: () => <AnimationContextExample />,
};

export const ImpactContext: Story = {
  parameters: { canvasHeight: 150 },
  /** Reuses the documentation example that reverses the direction of balls when they collide. */
  render: () => <ImpactContextExample />,
};

export const ParentContext: Story = {
  /** Reuses the documentation example that lays out a nested sprite and reports its parent geometry. */
  render: () => <ParentContextExample />,
};

export const PointerContext: Story = {
  /** Reuses the documentation example that moves and rotates a spaceship based on the pointer position. */
  render: () => <PointerContextExample />,
};

export const RenderingContext: Story = {
  args: { retina: false },
  /** Reuses the documentation example that reports canvas dimensions and frame counts with optional retina rendering. */
  render: ({ retina = false }) => <RenderingContextExample retina={retina} />,
};

export const SpeedContext: Story = {
  /** Reuses the documentation example that lets users change or pause a spaceship animation. */
  render: () => <SpeedContextExample />,
};
