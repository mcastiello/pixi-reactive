import type { PointData } from 'pixi.js';
import type { PixiContainerProps } from '@mcastiello/pixi-reactive';

export type ParticleRange = { min: number; max: number };
export type ParticleEase = ((time: number) => number) | ((time: number, beginning: number, change: number, duration: number) => number) |
  { cp: number; s: number; e: number }[];
export type ParticleValues<T> =
  | { start: T; end: T }
  | { list: { value: T; time: number }[]; isStepped?: boolean; ease?: ParticleEase };

type EmitterTiming = {
  lifetime: ParticleRange;
  frequency: number;
  pos?: PointData;
  ease?: ParticleEase;
  particlesPerWave?: number;
  spawnChance?: number;
  emitterLifetime?: number;
  maxParticles?: number;
  addAtBack?: boolean;
  emit?: boolean;
  autoUpdate?: boolean;
};

export type ParticleEmitterConfig = EmitterTiming & {
  alpha?: ParticleValues<number>;
  speed?: ParticleValues<number> & { minimumSpeedMultiplier?: number };
  minimumSpeedMultiplier?: number;
  maxSpeed?: number;
  acceleration?: PointData;
  scale?: ParticleValues<number> & { minimumScaleMultiplier?: number };
  minimumScaleMultiplier?: number;
  color?: ParticleValues<string>;
  startRotation?: ParticleRange;
  noRotation?: boolean;
  rotationSpeed?: ParticleRange;
  rotationAcceleration?: number;
  blendMode?: string;
  extraData?: unknown;
  spawnType?: string;
  spawnRect?: PointData & { w: number; h: number };
  spawnCircle?: PointData & { r: number; minR?: number };
  particleSpacing?: number;
  angleStart?: number;
  spawnPolygon?: PointData[] | PointData[][];
  orderedArt?: boolean;
};

export type PixiParticlesBasicProps = PixiContainerProps & {
  textures?: string;
  emit?: boolean;
};

export type PixiParticlesProps = PixiParticlesBasicProps & {
  config: ParticleEmitterConfig;
};
