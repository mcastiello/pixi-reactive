import { ShapeStyleType } from '../types';
import React from 'react';

const defaultShapeStyleContext: ShapeStyleType = {
  /** Accepts fill settings as a no-op outside a shape provider. */
  setFillStyle: () => null,
  /** Accepts stroke settings as a no-op outside a shape provider. */
  setLineStyle: () => null,
  /** Accepts hole definitions as a no-op outside a shape provider. */
  setHoles: () => null
};

export const ShapeStyleContext = React.createContext(defaultShapeStyleContext);
