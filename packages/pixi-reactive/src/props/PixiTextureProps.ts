import { EventListener } from '../types';

export type PixiTextureProps = {
  name?: string;
  src?: string;
  /** Runs after the current texture source loads successfully. */
  onLoad?: EventListener;
};
