import { Easing } from './Easing';
import type { ReactNode } from 'react';

export enum TweenState {
  Reset,
  Play,
  Stop,
  Loop,
  Alternate,
  Set
}

export enum TweenDirection {
  Forward,
  Backward
}

export type TweenAction = {
  type: TweenState;
  direction?: TweenDirection;
  duration: number;
  elapsed?: number;
};

export type Tween = {
  progress: number;
  direction: TweenDirection;
};

export type TweenControls = {
  /** Plays once from the current position. */
  play: (direction?: TweenDirection) => void;
  /** Repeats playback in a fixed direction. */
  loop: (direction?: TweenDirection) => void;
  /** Repeats playback, switching directions at each endpoint. */
  alternate: (direction?: TweenDirection) => void;
  /** Pauses playback and optionally resets the timeline to the beginning. */
  stop: (reset?: boolean) => void;
  /** Switches the current direction of playback. */
  reverse: () => void;
  /** Stops playback and seeks to a time in milliseconds. */
  setTime: (time: number) => void;
};

export type TweenProps = { [k in string]: number };
export type TweenData = TweenProps | number;

export type TweenContextType<T extends TweenData> = {
  state: T;
  controls: TweenControls;
};

export type TweenComponentProps = {
  [property: string]: unknown;
  children?: ReactNode;
  duration?: number;
  ease?: Easing;
  easeParams?: string;
  state?: TweenState;
  time?: number;
  direction?: TweenDirection;
  onAnimationStart?: () => void;
  onAnimationComplete?: () => void;
  onAnimationInvert?: () => void;
  onAnimationIterate?: () => void;
};

export enum TweenEvent {
  AnimationStart,
  AnimationComplete,
  AnimationIterate,
  AnimationInvert
}
