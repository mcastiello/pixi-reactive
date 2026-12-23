import React, { useContext, useEffect } from 'react';
import { ShapeStyleContext, GraphicsContext } from '../../contexts';
import { useId, useShapeStyleContext } from '../../hooks';
import { ShapeType } from '../../types';

/** Publishes a single drawing definition and collects styles and cutouts from its descendants. */
const Shape: React.FC<React.PropsWithChildren<ShapeType>> = ({ name, type, params, points, children }) => {
  const styleContext = useShapeStyleContext();
  const { drawShape, removeShape } = useContext(GraphicsContext);
  const { fill, line, holes } = styleContext;
  const id = useId(name);

  useEffect(/** Submits the geometry, fill, stroke, and cutouts together. */ () => {
    drawShape({ id, type, params, points, fill, line, holes });
  }, [id, type, params, fill, line, points, holes, drawShape]);

  useEffect(/** Registers removal by the current shape identifier. */ () => {
    return /** Removes this shape from the drawing list. */ () => {
      removeShape(id);
    };
  }, [id, removeShape]);

  return <ShapeStyleContext.Provider value={styleContext}>{children}</ShapeStyleContext.Provider>;
};

export default Shape;
