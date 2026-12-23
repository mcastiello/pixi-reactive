import * as PIXI from 'pixi.js';

export type RenderingContextType = {
  /** Requests a redraw of the active scene. */
  update: () => void;
  width: number;
  height: number;
  stage: PIXI.Container;
  renderId: number;
  /** Renders a container into a texture of the requested dimensions. Returns undefined until a renderer is available. */
  getTexture: <T extends PIXI.Container>(container: T, width: number, height: number) => PIXI.RenderTexture | undefined;
};

export enum RenderingContextAction {
  Update,
  Render
}

export type RenderingContextState = {
  width: number;
  height: number;
  renderId: number;
  update: boolean;
};

export type RenderAction = {
  type: RenderingContextAction;
};
