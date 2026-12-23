import type { Event, SkeletonData, TrackEntry } from '@esotericsoftware/spine-core';
import type { ISpineDebugRenderer, Spine, SpineBoundsProvider } from '@esotericsoftware/spine-pixi-v8';
import type { PointData, Ticker } from 'pixi.js';
import type { PixiContainerProps } from '@mcastiello/pixi-reactive';
import type { Ref } from 'react';

/** An animation to play immediately or queue on a Spine track. */
export type PixiSpineTrackEntry = {
  /** Animation name, or null to mix back to the setup pose. */
  animation: string | null;
  loop?: boolean;
  /** Seconds of delay for a queued entry. Zero lets Spine calculate the delay. */
  delay?: number;
  /** Seconds to crossfade from the previous entry. */
  mixDuration?: number;
  timeScale?: number;
  alpha?: number;
  reverse?: boolean;
};

/** One independently controlled Spine track and its optional animation queue. */
export type PixiSpineTrack = PixiSpineTrackEntry & {
  index: number;
  queue?: readonly PixiSpineTrackEntry[];
};

/** Crossfade duration in seconds for a particular animation pair. */
export type PixiSpineMix = {
  from: string;
  to: string;
  duration: number;
};

/** Scene properties, asset sources, playback controls, and runtime callbacks for a Spine rig. */
export type PixiSpineProps = PixiContainerProps & {
  /** Loaded skeleton alias. Omit when passing skeletonData directly. */
  resource?: string;
  atlas?: string;
  skeletonData?: SkeletonData;
  /** Requests reparsing when the contents of a loaded asset were changed in place. */
  assetRevision?: number | string;
  /** Scale passed to the Spine parser when loading an asset alias. */
  skeletonScale?: number;
  allowMissingRegions?: boolean;
  darkTint?: boolean;
  boundsProvider?: SpineBoundsProvider;
  debug?: boolean | ISpineDebugRenderer;
  /** An alternative to the Pixi Reactive canvas clock. The caller owns the ticker. */
  ticker?: Ticker;
  paused?: boolean;
  loop?: boolean;
  animation?: string;
  skin?: string;
  /** Additional skins composed in array order after the optional primary skin. */
  skins?: readonly string[];
  /** Visible attachment overrides by slot name. A null value hides the slot attachment. */
  attachments?: Readonly<Record<string, string | null>>;
  /** Bone positions in skeleton coordinates, keyed by bone name. */
  bones?: Readonly<Record<string, PointData>>;
  trackIndex?: number;
  speed?: number;
  /** Overrides the single-animation props when provided. */
  tracks?: readonly PixiSpineTrack[];
  defaultMix?: number;
  mixes?: readonly PixiSpineMix[];
  ref?: Ref<Spine>;
  /** Receives the native instance after it has been attached and configured. */
  onReady?: (spine: Spine) => void;
  onAnimationStart?: (entry: TrackEntry) => void;
  onAnimationInterrupt?: (entry: TrackEntry) => void;
  onAnimationEnd?: (entry: TrackEntry) => void;
  onAnimationDispose?: (entry: TrackEntry) => void;
  onAnimationComplete?: (entry: TrackEntry) => void;
  onAnimationEvent?: (entry: TrackEntry, event: Event) => void;
  onBeforeUpdateWorldTransforms?: (spine: Spine) => void;
  onAfterUpdateWorldTransforms?: (spine: Spine) => void;
};

/** Identifies the Spine slot that owns a group of React children. */
export type PixiSpineSlotProps = {
  slot: string | number;
  followAttachmentTimeline?: boolean;
  followSlotColor?: boolean;
};
