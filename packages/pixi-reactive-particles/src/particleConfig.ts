import { Color, type BLEND_MODES, type PointData } from 'pixi.js';
import type { ParticleEase, ParticleEmitterConfig, ParticleRange, ParticleValues } from './props/PixiParticlesProps';

export const radians = Math.PI / 180;

/** Samples between two bounds and leaves the random sequence untouched when they match. */
export function randomBetween(min: number, max: number) {
  return min === max ? min : min + Math.random() * (max - min);
}

/** Samples a configured lifetime or angle range, defaulting to zero when omitted. */
export function randomRange(range: ParticleRange | undefined) {
  return range ? randomBetween(range.min, range.max) : 0;
}

/** Normalizes single-argument, legacy four-argument, and piecewise quadratic easing to one progress function. */
export function easing(ease?: ParticleEase): (progress: number) => number {
  if (typeof ease === 'function') {
    if (ease.length === 4) {
      return /** Evaluates the legacy easing on a normalized unit interval. */ (progress) => ease(progress, 0, 1, 1);
    }
    return ease as (progress: number) => number;
  }
  if (!ease?.length) return /** Leaves progress unchanged when no curve is configured. */ (progress) => progress;
  return /** Evaluates the quadratic segment containing the current progress. */ (progress) => {
    const position = Math.min(ease.length, Math.max(0, progress * ease.length));
    const index = Math.min(Math.floor(position), ease.length - 1);
    const fraction = position - index;
    const { cp, s, e } = ease[index];
    return s * (1 - fraction) ** 2 + 2 * cp * fraction * (1 - fraction) + e * fraction ** 2;
  };
}

type Curve = { start: number; varies: boolean; at: (progress: number) => number };

/** Compiles legacy endpoints or timed keyframes and identifies constant values before the simulation starts. */
function curve<T>(
  values: ParticleValues<T> | undefined,
  fallback: number,
  decode: (value: T) => number,
  blend: (start: number, end: number, progress: number) => number,
): Curve {
  const keys = !values ? [] : 'list' in values ? values.list : [{ time: 0, value: values.start }, { time: 1, value: values.end }];
  const points = keys.map(
    /** Decodes each keyframe once before the curve is sampled. */ ({ time, value }) => ({ time, value: decode(value) }),
  );
  const start = points[0]?.value ?? fallback;
  const varies = points.some(/** Detects keyframes that differ from the initial value. */ (point) => point.value !== start);
  if (!varies) {
    return {
      start,
      varies,
      /** Returns the same value at every point in a constant curve. */
      at: () => start,
    };
  }

  const settings = values && 'list' in values ? values : undefined;
  const ease = easing(settings?.ease);
  return {
    start,
    varies,
    /** Samples the keyframe segment at eased progress, holding the previous value for stepped curves. */
    at(progress) {
      const position = ease(progress);
      let index = 0;
      while (index < points.length - 1 && position > points[index + 1].time) index++;
      const from = points[index];
      const to = points[index + 1];
      if (!to || settings?.isStepped) return from.value;
      const ratio = to.time === from.time ? 1 : (position - from.time) / (to.time - from.time);
      return blend(from.value, to.value, ratio);
    },
  };
}

/** Interpolates two values at a progress ratio. */
function lerp(from: number, to: number, ratio: number) {
  return from + (to - from) * ratio;
}

/** Compiles a scalar curve for particle alpha, scale, or speed. */
export function numericCurve(values: ParticleValues<number> | undefined, defaultValue: number) {
  return curve(values, defaultValue, /** Uses scalar keyframes directly. */ (value) => value, lerp);
}

/** Compiles legacy or CSS color values and interpolates each RGB channel independently. */
export function colorCurve(values: ParticleValues<string> | undefined) {
  return curve(
    values,
    0xffffff,
    /** Accepts legacy bare hex strings as well as CSS colors. */ (value) => {
      const input = /^[\da-f]{3,8}$/i.test(value) ? `#${value}` : value;
      return new Color(input).toNumber();
    },
    /** Blends RGB channels before packing them back into a tint. */ (from, to, ratio) => {
      const red = lerp((from >> 16) & 255, (to >> 16) & 255, ratio);
      const green = lerp((from >> 8) & 255, (to >> 8) & 255, ratio);
      const blue = lerp(from & 255, to & 255, ratio);
      return (red << 16) | (green << 8) | (blue | 0);
    },
  );
}

const blendModes = new Set<string>([
  'inherit', 'normal', 'add', 'multiply', 'screen', 'darken', 'lighten', 'erase', 'color-dodge', 'color-burn',
  'linear-burn', 'linear-dodge', 'linear-light', 'hard-light', 'soft-light', 'pin-light', 'difference', 'exclusion',
  'overlay', 'saturation', 'color', 'luminosity', 'normal-npm', 'add-npm', 'screen-npm', 'none', 'subtract', 'divide',
  'vivid-light', 'hard-mix', 'negation', 'min', 'max',
]);

/** Converts legacy blend labels to the names accepted by PixiJS 8. */
export function blendMode(name = 'normal'): BLEND_MODES {
  const mode = name.toLowerCase().replace(/[ _]+/g, '-');
  return blendModes.has(mode) ? mode as BLEND_MODES : 'normal';
}

type SpawnPoint = PointData & { direction: number };

/** Builds a sampler for positions and directions in the configured emitter shape. */
export function spawnShape(config: ParticleEmitterConfig): (index: number) => SpawnPoint {
  /** Samples the initial heading and converts it to PixiJS radians. */
  const startAngle = () => randomRange(config.startRotation) * radians;
  switch (config.spawnType) {
    case 'rect': {
      const rectangle = config.spawnRect;
      if (!rectangle) break;
      return /** Samples a uniform position within the rectangle. */ () => ({
        direction: startAngle(),
        x: rectangle.x + randomBetween(0, rectangle.w),
        y: rectangle.y + randomBetween(0, rectangle.h),
      });
    }
    case 'circle':
    case 'ring': {
      const circle = config.spawnCircle;
      if (!circle) break;
      const isRing = config.spawnType === 'ring';
      const minRadius = isRing ? circle.minR ?? 0 : 0;
      return /** Samples the radius and angle, using the radial heading for rings. */ () => {
        const rotation = startAngle();
        const radius = randomBetween(minRadius, circle.r);
        const angle = randomBetween(0, Math.PI * 2);
        return {
          direction: rotation + (isRing ? angle : 0),
          x: circle.x + Math.cos(angle) * radius,
          y: circle.y + Math.sin(angle) * radius,
        };
      };
    }
    case 'burst':
      return /** Places a wave at the origin and uses its index to space particle headings. */ (index) => ({
        x: 0,
        y: 0,
        direction: (config.particleSpacing ? (config.angleStart ?? 0) + config.particleSpacing * index : randomBetween(0, 360)) * radians,
      });
    case 'polygonalChain': {
      const polygon = config.spawnPolygon ?? [];
      const chains = polygon.length && !Array.isArray(polygon[0]) ? [polygon as PointData[]] : polygon as PointData[][];
      // Weight every segment by length and skip the gaps between separate chains.
      let totalLength = 0;
      const segments = chains
        .flatMap(/** Turns each chain into segments in path order. */ (chain) => chain.slice(1).map(
          /** Records the length and cumulative starting distance of the segment. */ (end, index) => {
            const start = chain[index];
            const length = Math.hypot(end.x - start.x, end.y - start.y);
            const distance = totalLength;
            totalLength += length;
            return { start, end, length, distance };
          },
        ))
        .filter(/** Skips repeated points that have no segment length. */ ({ length }) => length > 0);
      if (!segments.length) break;
      return /** Samples a distance along the chains and interpolates its position. */ () => {
        const direction = startAngle();
        const distance = randomBetween(0, totalLength);
        const segment = segments.find(
          /** Finds the segment containing the sampled distance. */ (section) => distance <= section.distance + section.length,
        ) ?? segments[segments.length - 1];
        const fraction = (distance - segment.distance) / segment.length;
        return { direction, x: lerp(segment.start.x, segment.end.x, fraction), y: lerp(segment.start.y, segment.end.y, fraction) };
      };
    }
  }
  return /** Emits from the origin with the configured initial heading. */ () => ({ direction: startAngle(), x: 0, y: 0 });
}
