export type SpeedContextType = {
  speed: number;
  /** Doubles playback speed or resumes a paused timeline at normal speed. */
  increase: () => void;
  /** Halves playback speed. */
  decrease: () => void;
  /** Sets an explicit nonnegative playback multiplier. */
  setSpeed: (value: number) => void;
  /** Stops animated time by setting speed to zero. */
  pause: () => void;
  /** Restores normal playback speed. */
  play: () => void;
};

export enum SpeedContextAction {
  Increase,
  Decrease,
  Pause,
  Play,
  Set
}

export type SpeedAction = {
  type: SpeedContextAction;
  value?: number;
};

export type SpeedState = {
  speed: number;
};
