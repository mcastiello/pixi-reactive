import { GraphicsContextType } from '../types';
import React from 'react';

const defaultGraphicsContext: GraphicsContextType = {
  /** Accepts shape declarations as a no-op outside a graphics or hole provider. */
  drawShape: () => null,
  /** Accepts shape cleanup as a no-op outside a graphics or hole provider. */
  removeShape: () => null
};

export const GraphicsContext = React.createContext(defaultGraphicsContext);
