import type { Spine } from '@esotericsoftware/spine-pixi-v8';
import { createContext, useContext } from 'react';

export const SpineContext = createContext<Spine | undefined>(undefined);

/** Returns the nearest mounted Spine instance, or undefined until its assets are ready. */
export function useSpine() {
  return useContext(SpineContext);
}
