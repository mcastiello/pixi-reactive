import type { Meta, StoryObj } from '@storybook/react-vite';
import { UseAnimatedEffectExample } from '../src/views/pages/UseAnimatedEffect';
import { UseAnimatedProgressExample } from '../src/views/pages/UseAnimatedProgress';
import { UseKeyboardExample } from '../src/views/pages/UseKeyboard';
import { UseTweenAnimationExample } from '../src/views/pages/UseTweenAnimation';

const meta = { title: 'Hooks' } satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

export const UseAnimatedEffect: Story = {
  /** Reuses the documentation example that moves a spaceship with a callback on animation frames. */
  render: () => <UseAnimatedEffectExample />,
};

export const UseAnimatedProgress: Story = {
  /** Reuses the documentation example that moves a spaceship according to normalized animation progress. */
  render: () => <UseAnimatedProgressExample />,
};

export const UseKeyboard: Story = {
  parameters: { canvasHeight: 400 },
  /** Reuses the documentation example that moves a spaceship from keyboard input. */
  render: () => <UseKeyboardExample />,
};

export const UseTweenAnimation: Story = {
  /** Reuses the documentation example that loops a spaceship position tween across the canvas. */
  render: () => <UseTweenAnimationExample />,
};
