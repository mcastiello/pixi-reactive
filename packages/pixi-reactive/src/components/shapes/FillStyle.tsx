import React, { useContext, useEffect } from 'react';
import { PropsContext, ShapeStyleContext, ShapeTextureContext } from '../../contexts';
import { usePropsContext, useShapeTextureContext } from '../../hooks';
import { FillStyleType } from '../../types';

/** Applies color, opacity, and an optional child texture to the enclosing shape's fill. */
const FillStyle: React.FC<React.PropsWithChildren<FillStyleType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<FillStyleType>(props);
  const { properties } = propsContext;
  const { alpha = 1, color = 0xffffff } = properties;
  const shapeTextureContext = useShapeTextureContext();
  const { texture, matrix } = shapeTextureContext;
  const { setFillStyle } = useContext(ShapeStyleContext);

  useEffect(/** Applies the latest fill to the shape after resolving its texture. */ () => {
    setFillStyle({
      alpha,
      color,
      texture,
      matrix
    });

    return /** Clears the fill this component supplied. */ () => {
      setFillStyle(undefined);
    };
  }, [alpha, color, texture, matrix, setFillStyle]);

  return (
    <PropsContext.Provider value={propsContext}>
      <ShapeTextureContext.Provider value={shapeTextureContext}>{children}</ShapeTextureContext.Provider>
    </PropsContext.Provider>
  );
};

export default FillStyle;
