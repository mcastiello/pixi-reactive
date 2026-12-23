import React, { useContext, useEffect, useState } from 'react';
import * as PIXI from 'pixi.js';
import { ParentContext, RenderingContext } from '../contexts';
import { useGraphicsProps, useSpriteProps, useTextureUpdate, useAlignedPosition } from '../hooks';
import { isSprite, PixiTextProps } from '../props';
import { BlendModes, defaultTextStyle, TextGradient, TextStyle } from '../types';
import { OwnedPixiDisplayObject as PixiDisplayObject } from './PixiDisplayObject';

/**
 * Converts legacy text style options into PixiJS text styling, including outline, shadow, and gradient definitions.
 * @param style - Reactive text style supplied by the caller.
 * @returns The equivalent PixiJS style options.
 */
function toPixiStyle(style: TextStyle): PIXI.TextStyleOptions {
  const {
    dropShadow, dropShadowAlpha, dropShadowAngle, dropShadowBlur, dropShadowColor, dropShadowDistance,
    fill, fillGradientStops, fillGradientType, fontWeight, lineJoin, miterLimit, stroke, strokeThickness,
    ...plainStyle
  } = style;
  const gradient = fillGradientStops?.length ? new PIXI.FillGradient({
    type: 'linear',
    end: fillGradientType === TextGradient.LinearVertical ? { x: 0, y: 1 } : { x: 1, y: 0 },
    colorStops: fillGradientStops.map(/** Distributes the supplied gradient colors evenly over the gradient. */ (color, index, stops) => ({
      color,
      offset: index / Math.max(1, stops.length - 1),
    })),
  }) : undefined;

  return {
    ...plainStyle,
    fontWeight: fontWeight?.toLowerCase() as PIXI.TextStyleFontWeight | undefined,
    fill: gradient ?? fill,
    dropShadow: dropShadow ? {
      alpha: dropShadowAlpha,
      angle: dropShadowAngle,
      blur: dropShadowBlur,
      color: dropShadowColor,
      distance: dropShadowDistance,
    } : false,
    stroke: strokeThickness ? { color: stroke, width: strokeThickness, join: lineJoin, miterLimit } : undefined,
  };
}

/** Renders text as a display object in a container, or rasterizes it into a texture when placed directly inside a sprite. */
const PixiText: React.FC<PixiTextProps> = ({ children, style = defaultTextStyle, ...props }) => {
  const { anchorX = 0, anchorY = 0, blendMode = BlendModes.Normal, roundPixels = false, tint = 0xffffff } = props;
  const { update, getTexture } = useContext(RenderingContext);
  const { parent } = useContext(ParentContext);
  const [text] = useState(/** Allocates a single Pixi text object for this component. */ () => new PIXI.Text());
  const [texture, setTexture] = useState<PIXI.Texture>();
  const isTextureMode = isSprite(parent);

  useSpriteProps(text, { anchorX, anchorY, roundPixels });
  useGraphicsProps(text, { blendMode, tint });
  useAlignedPosition(text, props);

  useEffect(/** Applies current text and style and generates a texture for sprite parents. */ () => {
    text.text = String(children ?? '');
    text.style = toPixiStyle(style);
    if (isTextureMode) {
      const { width, height } = text.getLocalBounds();
      setTexture(getTexture(text, Math.max(1, Math.ceil(width)), Math.max(1, Math.ceil(height))));
    }
    update();
  }, [children, style, text, update, getTexture, isTextureMode]);

  useTextureUpdate(texture);

  return isTextureMode ? null : <PixiDisplayObject item={text} {...props} x={undefined} y={undefined} />;
};

export default PixiText;
