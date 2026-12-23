import { PropsContext } from '@mcastiello/pixi-reactive';
import React, { useCallback, useContext, useEffect } from 'react';
import { useTweenAnimation } from '../hooks/tweenHooks';
import { TweenContext } from '../contexts/TweenContext';
import { TweenComponentProps, TweenDirection, TweenEvent, TweenProps, TweenState } from '../types';

/** Animates numeric Pixi properties and exposes the current tween and controls to descendants. */
const PixiTween: React.FC<TweenComponentProps> = ({
  duration = 1000,
  ease,
  easeParams,
  state = TweenState.Stop,
  direction = TweenDirection.Forward,
  time,
  children,
  onAnimationStart,
  onAnimationComplete,
  onAnimationInvert,
  onAnimationIterate,
  ...props
}) => {
  const { properties, updateProperties } = useContext(PropsContext);
  /** Dispatches a timeline event to the corresponding component callback. */
  const handler = useCallback(
    /** Invokes the optional callback associated with the emitted event. */ (event: TweenEvent) => {
      switch (event) {
        case TweenEvent.AnimationStart:
          onAnimationStart?.();
          break;
        case TweenEvent.AnimationComplete:
          onAnimationComplete?.();
          break;
        case TweenEvent.AnimationIterate:
          onAnimationIterate?.();
          break;
        case TweenEvent.AnimationInvert:
          onAnimationInvert?.();
          break;
      }
    },
    [onAnimationStart, onAnimationComplete, onAnimationInvert, onAnimationIterate]
  );
  const targets = Object.fromEntries(
    Object.entries(props).filter(
      /** Selects properties that can be interpolated numerically. */ (entry): entry is [string, number] => typeof entry[1] === 'number',
    ),
  );
  const tween = useTweenAnimation(properties as TweenProps, targets, duration, ease, easeParams, handler);
  const { state: tweenState, controls } = tween;
  const { setTime, play, stop, alternate, loop } = controls;

  useEffect(/** Seeks the stopped timeline when the caller provides an explicit time. */ () => {
    if (typeof time === 'number') {
      setTime(time);
    }
  }, [time, setTime]);

  useEffect(/** Applies the requested playback mode and direction. */ () => {
    switch (state) {
      case TweenState.Play:
        play(direction);
        break;
      case TweenState.Loop:
        loop(direction);
        break;
      case TweenState.Alternate:
        alternate(direction);
        break;
      case TweenState.Stop:
        stop(false);
        break;
      case TweenState.Reset:
        stop(true);
    }
  }, [state, direction, play, stop, alternate, loop]);

  useEffect(/** Publishes interpolated values to the parent Pixi property context. */ () => {
    updateProperties(tweenState);
  }, [tweenState, updateProperties]);

  return <TweenContext.Provider value={tween}>{children}</TweenContext.Provider>;
};

export default PixiTween;
