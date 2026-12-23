import React, { useContext, useEffect, useState } from 'react';
import * as PIXI from 'pixi.js';
import { ParentContext, PropsContext, RenderingContext } from '../contexts';
import { useTexture, useRelativePosition, usePropsContext } from '../hooks';
import { PixiMaskProps } from '../props';

/** Masks the current Pixi display object with a sprite. While enabled, the mask follows the parent's anchor and can receive a texture from children. */
const PixiMask: React.FC<React.PropsWithChildren<PixiMaskProps>> = ({ children, ...props }) => {
  const [sprite] = useState(/** Allocates the retained sprite that supplies the mask. */ () => new PIXI.Sprite());
  const propsContext = usePropsContext<PixiMaskProps>(props);
  const parentContext = useContext(ParentContext);
  const { update } = useContext(RenderingContext);
  const { properties } = propsContext;
  const { texture, enabled = true } = properties;
  const { parent } = parentContext;
  const [left, top] = useRelativePosition((parent as unknown) as PIXI.Sprite | undefined);

  useTexture(sprite, texture);

  useEffect(/** Attaches the mask while masking is enabled. */ () => {
    if (enabled) {
      parent.mask = sprite;
      parent.allowChildren = true;
      parent.addChild(sprite);
      update();
    }

    return /** Clears this mask when disabled or removed. */ () => {
      if (parent.destroyed || parent.mask !== sprite) return;
      parent.removeChild(sprite);
      parent.mask = null;
      update();
    };
  }, [sprite, parent, enabled, update]);

  useEffect(/** Matches the mask anchor to the parent anchor. */ () => {
    sprite.anchor.set(-left, -top);
  }, [sprite, left, top]);

  return (
    <ParentContext.Provider value={{ ...parentContext, parent: sprite }}>
      <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>
    </ParentContext.Provider>
  );
};

export default PixiMask;
