import React, { useContext, useEffect } from 'react';
import { PropsContext, ShapeStyleContext, ShapeTextureContext } from '../../contexts';
import { usePropsContext, useShapeTextureContext } from '../../hooks';
import { LineCap, LineJoin, LineStyleType } from '../../types';

/** Configures the enclosing shape's stroke, including cap, join, alignment, and optional texture. */
const LineStyle: React.FC<React.PropsWithChildren<LineStyleType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<LineStyleType>(props);
  const { properties } = propsContext;
  const {
    alpha = 1,
    color = 0x000000,
    alignment = 0.5,
    width = 1,
    cap = LineCap.Butt,
    join = LineJoin.Miter,
    miterLimit = 10,
    native = false
  } = properties;
  const shapeTextureContext = useShapeTextureContext();
  const { texture, matrix } = shapeTextureContext;
  const { setLineStyle } = useContext(ShapeStyleContext);

  useEffect(/** Applies stroke changes and resolved texture to the current shape. */ () => {
    setLineStyle({ alpha, color, texture, matrix, alignment, width, cap, join, miterLimit, native });

    return /** Clears the stroke owned by this component. */ () => {
      setLineStyle(undefined);
    };
  }, [alpha, color, texture, matrix, alignment, width, cap, join, miterLimit, native, setLineStyle]);

  return (
    <PropsContext.Provider value={propsContext}>
      <ShapeTextureContext.Provider value={shapeTextureContext}>{children}</ShapeTextureContext.Provider>
    </PropsContext.Provider>
  );
};

export default LineStyle;
