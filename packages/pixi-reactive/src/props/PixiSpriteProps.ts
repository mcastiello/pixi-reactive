import type { Container, Sprite, Texture } from 'pixi.js';
import { GenericEventType, GenericType, ImpactType, PropValue } from '../types';
import { GraphicsPropsType } from './PixiGraphicsProps';

/** Identifies a container with the texture and anchor properties used by sprite components. */
export const isSprite = (element: Container): element is Sprite => {
  return 'texture' in element && 'anchor' in element;
};

export type UpdatableTextureType = {
  texture?: string | Texture;
};

export type SpritePropsType = {
  alignX?: number;
  alignY?: number;
  anchorX?: number;
  anchorY?: number;
  roundPixels?: boolean;
};

export enum SpriteProps {
  AnchorX = 'anchorX',
  AnchorY = 'anchorY',
  RoundPixels = 'roundPixels'
}

export type SpritePropsMap = Map<SpriteProps, PropValue>;

export type PixiSpriteProps = GenericType & GenericEventType & GraphicsPropsType & ImpactType & SpritePropsType & UpdatableTextureType;
