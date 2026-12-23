import type { Meta, StoryObj } from '@storybook/react-vite';
import { AreaExample } from '../src/views/pages/Area';

const meta = { title: 'Types' } satisfies Meta;
export default meta;

type Story = StoryObj<{ enabled?: boolean }>;

export const Area: Story = {
  args: { enabled: true },
  /** Reuses the documentation example that limits hue rotation to a region of the canvas. */
  render: ({ enabled = true }) => <AreaExample enabled={enabled} />,
};
