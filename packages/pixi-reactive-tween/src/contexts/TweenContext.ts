import React from 'react';
import { TweenContextType, TweenProps } from '../types';

const defaultTweenContext: TweenContextType<TweenProps> = {
  state: {},
  controls: {
    /** Leaves the default state unchanged when no tween is available to play. */
    play: () => null,
    /** Leaves the default state unchanged when no tween is available to loop. */
    loop: () => null,
    /** Leaves the default state unchanged when no tween can alternate directions. */
    alternate: () => null,
    /** Leaves the default state unchanged when no tween can stop or reset. */
    stop: () => null,
    /** Leaves the default state unchanged when no tween can change directions. */
    reverse: () => null,
    /** Leaves the default state unchanged when no tween timeline can seek. */
    setTime: () => null
  }
};

export const TweenContext = React.createContext(defaultTweenContext);
