import React from 'react';
import { PointsContextType } from '../types';

const defaultPointsContext: PointsContextType = {
  points: [],
  /** Accepts point declarations as a no-op outside a path or polygon provider. */
  addPoint: () => null,
  /** Accepts point cleanup as a no-op outside a path or polygon provider. */
  removePoint: () => null
};

export const PointsContext = React.createContext(defaultPointsContext);
