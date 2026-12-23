import { GenericEventType, GenericType, ImpactType } from '../types';
import * as PIXI from 'pixi.js';

export type PixiDisplayObjectProps<T extends PIXI.Container> = GenericType &
  ImpactType &
  GenericEventType & {
    item: T;
    /** Destroys the supplied object after it is detached on replacement or unmount. Defaults to false. */
    destroyOnUnmount?: boolean;
  };
