import PIXI from 'pixi.js';
import { Area } from './GraphicsTypes';

export type ImpactContextItem<T extends PIXI.Container> = {
  item: T;
  area: Area;
  className: string;
  filter: string[];
};

export type ImpactType = {
  impactArea?: Area;
  impactClassName?: string;
  impactFilter?: string[];
  /** Receives the sorted class names of objects whose collision areas match the current object's detection criteria. */
  onImpact?: (impacts: string[]) => void;
  detectImpacts?: boolean;
};

export type ImpactContextType<T extends PIXI.Container> = {
  items: ImpactContextItem<T>[],
  /** Registers a display object's current collision area, class, and filter. */
  updateItem: (item: ImpactContextItem<T>) => void,
  /** Unregisters a display object from collision detection. */
  removeItem: (item: ImpactContextItem<T>) => void
};

export enum ImpactAction {
  Update, Remove
}

export type ImpactActionType<T extends PIXI.Container> = {
  type: ImpactAction,
  item: ImpactContextItem<T>
}
