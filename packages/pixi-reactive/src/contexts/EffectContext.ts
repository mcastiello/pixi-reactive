import React from 'react';
import { EffectContextType } from '../types';

export const EffectContext = React.createContext<EffectContextType>({
  /** Accepts effect updates as a no-op until an enclosing color filter supplies a registry. */
  updateEffect: () => null,
  /** Accepts effect removals as a no-op until an enclosing color filter supplies a registry. */
  removeEffect: () => null
});
