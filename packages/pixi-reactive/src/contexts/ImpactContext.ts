import * as PIXI from 'pixi.js';
import React from 'react';
import { ImpactContextType } from '../types';

const defaultImpactContext: ImpactContextType<PIXI.Container> = {
  items: [],
  /** Accepts collision registrations as a no-op outside a canvas impact registry. */
  updateItem: () => null,
  /** Accepts collision cleanup as a no-op outside a canvas impact registry. */
  removeItem: () => null
};

export const ImpactContext = React.createContext<ImpactContextType<PIXI.Container>>(defaultImpactContext);
