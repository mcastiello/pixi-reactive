import { SpeedContextType, SpeedState } from '../types';
import React from 'react';

const defaultSpeedContext: SpeedContextType = {
  speed: 1,
  /** Accepts play requests as a no-op outside a canvas speed provider. */
  play: () => null,
  /** Accepts pause requests as a no-op outside a canvas speed provider. */
  pause: () => null,
  /** Accepts speed increase requests as a no-op outside a canvas speed provider. */
  increase: () => null,
  /** Accepts speed decrease requests as a no-op outside a canvas speed provider. */
  decrease: () => null,
  /** Accepts explicit speeds as a no-op outside a canvas speed provider. */
  setSpeed: () => null
};

export const initialSpeedState: SpeedState = {
  speed: 1
};

export const SpeedContext = React.createContext(defaultSpeedContext);
