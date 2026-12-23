import * as PIXI from 'pixi.js';
import { RenderingContextType } from '../types';
import React from 'react';

const defaultRenderingContext: RenderingContextType = {
  /** Accepts render requests as a no-op outside a mounted canvas. */
  update: () => null,
  /** Returns undefined when no renderer is available to produce a texture. */
  getTexture: () => undefined,
  width: 0,
  height: 0,
  renderId: 0,
  stage: new PIXI.Container()
};

export const RenderingContext = React.createContext(defaultRenderingContext);
