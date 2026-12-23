import React, { useState } from 'react';
import * as PIXI from 'pixi.js';
import { PropsContext } from '../contexts';
import { useSpriteProps, useTexture, useAlignedPosition, useGraphicsProps, usePropsContext } from '../hooks';
import { PixiSpriteProps } from '../props';
import { BlendModes } from '../types';
import { OwnedPixiDisplayObject as PixiDisplayObject } from './PixiDisplayObject';

/** Creates a textured Pixi sprite with optional alignment to its parent, visual styles, events, and nested effects or textures. */
const PixiSprite: React.FC<React.PropsWithChildren<PixiSpriteProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiSpriteProps>(props);
  const { properties } = propsContext;
  const [sprite] = useState(/** Allocates the sprite once so texture and transform updates retain its identity. */ () => new PIXI.Sprite());
  const { anchorX = 0, anchorY = 0, blendMode = BlendModes.Normal, roundPixels = false, tint = 0xffffff } = properties;

  useTexture(sprite, properties.texture, properties.width, properties.height);

  useSpriteProps(sprite, {
    anchorX,
    anchorY,
    roundPixels
  });

  useGraphicsProps(sprite, {
    blendMode,
    tint
  });

  useAlignedPosition(sprite, properties);

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiDisplayObject item={sprite} {...properties} x={undefined} y={undefined} width={undefined} height={undefined}>
        {children}
      </PixiDisplayObject>
    </PropsContext.Provider>
  );
};

export default PixiSprite;
