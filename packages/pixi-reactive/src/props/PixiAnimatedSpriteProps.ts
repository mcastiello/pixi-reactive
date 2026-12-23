import * as PIXI from 'pixi.js';
import { EventListener } from '../types';
import { PixiSpriteProps } from './PixiSpriteProps';

/** Narrows a Pixi container that exposes an animation frame texture collection to an animated sprite. */
export const isAnimatedSprite = (item: PIXI.Container): item is PIXI.AnimatedSprite => {
  return !!((item as unknown) as PIXI.AnimatedSprite).textures;
};

export type AnimatedSpriteProps = {
  frames?: string[] | string;
  playing?: boolean;
  resetOnStop?: boolean;
  currentFrame?: number;
  fps?: number;
  /** Runs when playback reaches the final frame of the sequence. */
  onAnimationComplete?: EventListener;
};

export type PixiAnimatedSpriteProps = PixiSpriteProps & AnimatedSpriteProps;
