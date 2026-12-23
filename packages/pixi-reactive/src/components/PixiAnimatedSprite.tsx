import React, { useContext, useEffect, useState } from 'react';
import * as PIXI from 'pixi.js';
import { RenderingContext, PropsContext } from '../contexts';
import { useFrames, useSpriteProps, useTexture, useFrameAnimation, useAlignedPosition, useGraphicsProps, usePropsContext } from '../hooks';
import { PixiAnimatedSpriteProps } from '../props';
import { BlendModes } from '../types';
import { OwnedPixiDisplayObject as PixiDisplayObject } from './PixiDisplayObject';

/** Creates a sprite that plays resolved frames at the requested frame rate. Children can supply textures as animation frames. */
const PixiAnimatedSprite: React.FC<React.PropsWithChildren<PixiAnimatedSpriteProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiAnimatedSpriteProps>(props);
  const { properties } = propsContext;
  const [sprite] = useState(/** Creates the retained sprite. The canvas clock advances its frames. */ () => new PIXI.AnimatedSprite({ textures: [PIXI.Texture.EMPTY], autoUpdate: false }));
  const { update } = useContext(RenderingContext);
  const { anchorX = 0, anchorY = 0, blendMode = BlendModes.Normal, roundPixels = false, tint = 0xffffff } = properties;
  const { playing = false, resetOnStop = true, currentFrame = 0, fps = 60, onAnimationComplete } = properties;
  const [frameId, setFrameId] = useState(0);

  useTexture(sprite, properties.texture, properties.width, properties.height);

  const frameCount = useFrames(sprite, properties.frames);
  const initialFrame = Number.isFinite(currentFrame)
    ? Math.max(0, Math.min(Math.trunc(currentFrame), frameCount - 1))
    : 0;
  const frame = useFrameAnimation(initialFrame, frameCount, fps, playing);

  useSpriteProps(sprite, {
    anchorX,
    anchorY,
    roundPixels
  });

  useGraphicsProps(sprite, {
    blendMode,
    tint
  });

  useEffect(/** Restores the configured initial frame when stopped. */ () => {
    if (!playing && resetOnStop) {
      setFrameId(initialFrame);
    }
  }, [playing, resetOnStop, initialFrame]);

  useEffect(/** Applies the selected frame and invalidates the scene. */ () => {
    if (frameId >= 0 && frameId < sprite.totalFrames) {
      sprite.gotoAndStop(frameId);
      update();
    }
  }, [frameId, sprite, update]);

  useEffect(/** Tracks the active frame and reports the end of the sequence. */ () => {
    if (playing && !isNaN(frame)) {
      if (frame === frameCount - 1 && onAnimationComplete && frameCount > 0) {
        onAnimationComplete();
      }
      setFrameId(frame);
    }
  }, [frame, frameCount, playing, onAnimationComplete]);

  useAlignedPosition(sprite, properties);

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiDisplayObject item={sprite} {...properties} x={undefined} y={undefined} width={undefined} height={undefined}>
        {children}
      </PixiDisplayObject>
    </PropsContext.Provider>
  );
};

export default PixiAnimatedSprite;
