import { ShapeTextureType } from '../types';
import React from 'react';

const defaultShapeTextureContext: ShapeTextureType = {
  /** Accepts texture transforms as a no-op outside a shape style provider. */
  setMatrix: () => null,
  /** Accepts textures as a no-op outside a shape style provider. */
  setTexture: () => null
};

export const ShapeTextureContext = React.createContext(defaultShapeTextureContext);
