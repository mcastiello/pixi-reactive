// @vitest-environment jsdom
import React from 'react';
import type { Container, Particle, ParticleContainer } from 'pixi.js';
import { expect, it, vi } from 'vitest';
import thrusterConfig from '../../../docs/src/views/thruster.json';
import { importPixiWithCanvas, render } from '../../pixi-reactive/test/render';
import { ParticleEmitter } from '../src/ParticleEmitter';
import type { ParticleEmitterConfig } from '../src';

const PIXI = await importPixiWithCanvas();
const { AnimationContext, ParentContext, RenderingContext, TextureContext } = await import('@mcastiello/pixi-reactive');
const { PixiParticles } = await import('../src');

/** Reads the native particles from the emitter's batches in their rendered order. */
const particlesIn = (container: Container) => (container.children as ParticleContainer<Particle>[])
  .flatMap(/** Expands each batch into its ordered native particles. */ (batch) => batch.particleChildren);

const baseConfig = { pos: { x: 0, y: 0 }, frequency: 1, lifetime: { min: 2, max: 2 } };

it('emits with named textures, advances from canvas frames, and cleans up on replacement and unmount', /** Verifies the React adapter owns each emitter for its full lifecycle. */ () => {
  const stage = new PIXI.Container();
  const texture = PIXI.Texture.WHITE;
  const textures = { flame: texture, spriteSheet: ['flame'] };
  const config = { lifetime: { min: 1, max: 1 }, frequency: 0.1, pos: { x: 4, y: 5 }, maxParticles: 10, blendMode: 'add' };
  const update = vi.fn();
  const advance = vi.spyOn(ParticleEmitter.prototype, 'update');
  const destroy = vi.spyOn(ParticleEmitter.prototype, 'destroy');

  /** Renders the emitter with a synthetic canvas frame and the requested texture names. */
  function scene(frameId: number, elapsed: number, emit: boolean, emitterConfig = config, textureNames?: string) {
    const frame = { frameId, elapsed, fps: 0, averageFps: 0, minFps: 0, maxFps: 0, history: [] };
    return (
      <RenderingContext.Provider value={{
        stage,
        /** The scene gets named textures from TextureContext and creates no render textures. */
        getTexture: () => undefined,
        update, renderId: 0, width: 100, height: 100,
      }}>
        <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
          <TextureContext.Provider value={{ textures, resources: {} }}>
            <AnimationContext.Provider value={frame}>
              <PixiParticles name="emitter" textures={textureNames} config={emitterConfig} emit={emit} />
            </AnimationContext.Provider>
          </TextureContext.Provider>
        </ParentContext.Provider>
      </RenderingContext.Provider>
    );
  }

  const view = render(scene(0, 0, false));
  const container = stage.getChildByLabel('emitter') as Container;
  const emptyEmitter = advance.mock.contexts.at(-1) as ParticleEmitter;
  expect(container.children).toHaveLength(0);

  const namedTextures = 'missing flame spriteSheet';
  update.mockClear();
  advance.mockClear();
  view.update(scene(1, 200, true, config, namedTextures));

  expect(advance).toHaveBeenLastCalledWith(0.2);
  expect(update).toHaveBeenCalled();
  const firstEmitter = advance.mock.contexts.at(-1) as ParticleEmitter;
  expect(container.children[0]).toBeInstanceOf(PIXI.ParticleContainer);
  expect(particlesIn(container).length).toBeGreaterThan(0);
  expect(particlesIn(container).every(/** Checks that missing names and atlas lists never become particle textures. */ (particle) => particle.texture === texture)).toBe(true);
  expect(container.children[0].blendMode).toBe('add');

  const count = particlesIn(container).length;
  view.update(scene(2, 200, false, config, namedTextures));
  expect(particlesIn(container)).toHaveLength(count);
  expect(destroy.mock.contexts).toEqual([emptyEmitter]);

  view.update(scene(3, 0, false, { ...config, frequency: 0.2 }, namedTextures));
  const secondEmitter = advance.mock.contexts.at(-1) as ParticleEmitter;
  expect(secondEmitter).not.toBe(firstEmitter);
  expect(destroy.mock.contexts).toEqual([emptyEmitter, firstEmitter]);
  expect(container.children).toHaveLength(0);

  view.unmount();
  expect(destroy.mock.contexts).toEqual([emptyEmitter, firstEmitter, secondEmitter]);
  expect(stage.children).toHaveLength(0);
});

it('preserves the published thruster scale, alpha, velocity, textures, and lifetime', /** Samples the original docs configuration against a fixed random sequence. */ () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const stage = new PIXI.Container();
  const texture = PIXI.Texture.WHITE;
  const emitter = new ParticleEmitter(stage, [texture], thrusterConfig);

  emitter.update(0.03);
  const particles = particlesIn(stage);
  expect(particles).toHaveLength(30);
  for (const particle of particles) {
    expect(particle.texture).toBe(texture);
    expect(particle.scaleX).toBe(0.25);
    expect(particle.scaleY).toBe(0.25);
  }
  expect(particles[0].x).toBeCloseTo(-4);
  expect(particles[0].alpha).toBeCloseTo(0.464);

  emitter.emit = false;
  emitter.update(0.2);
  expect(stage.children).toHaveLength(0);
  emitter.destroy();
});

it('supports legacy start/end gradients and spawning without loaded textures', /** Checks the midpoint opacity and fallback texture before assets load. */ () => {
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], {
    pos: { x: 4, y: 5 },
    frequency: 1,
    lifetime: { min: 1, max: 1 },
    alpha: { start: 0.8, end: 0 },
  });
  emitter.update(0.5);
  const [particle] = particlesIn(stage);
  expect(particle.alpha).toBeCloseTo(0.4);
  expect(particle).toMatchObject({ x: 4, y: 5, texture: PIXI.Texture.EMPTY });
  emitter.destroy();
});

it.each<{ config: Partial<ParticleEmitterConfig>; expected: [number, number, number] }>([
  { config: { spawnType: 'rect', spawnRect: { x: 1, y: 2, w: 6, h: 8 } }, expected: [4, 6, 0] },
  { config: { spawnType: 'ring', spawnCircle: { x: 5, y: 5, minR: 2, r: 4 } }, expected: [2, 5, Math.PI] },
  { config: { spawnType: 'burst', angleStart: 90, particleSpacing: 30 }, expected: [0, 0, Math.PI / 2] },
  { config: { spawnType: 'polygonalChain', spawnPolygon: [[{ x: 0, y: 0 }, { x: 6, y: 0 }], [{ x: 10, y: 0 }, { x: 10, y: 2 }]] }, expected: [4, 0, 0] },
])('uses the $config.spawnType geometry from the legacy config', /** Verifies the spawn position and heading for each shape. */ ({ config, expected }) => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], { ...baseConfig, ...config });
  emitter.update(0);

  const [particle] = particlesIn(stage);
  expect(particle.x).toBeCloseTo(expected[0]);
  expect(particle.y).toBeCloseTo(expected[1]);
  expect(particle.rotation).toBeCloseTo(expected[2]);
  emitter.destroy();
});

it('preserves ordered textures and reverse layering across distinct texture sources', /** Checks draw order when the emitter splits particles into multiple batches. */ () => {
  const stage = new PIXI.Container();
  const source = new PIXI.TextureSource({ width: 16, height: 16 });
  const first = new PIXI.Texture({ source });
  const second = new PIXI.Texture({ source, frame: new PIXI.Rectangle(0, 0, 8, 8) });
  const third = PIXI.Texture.WHITE;
  const emitter = new ParticleEmitter(stage, [first, second, third], {
    ...baseConfig, orderedArt: true, addAtBack: true, particlesPerWave: 3,
  });
  emitter.update(0);

  expect(stage.children).toHaveLength(2);
  expect(particlesIn(stage).map(/** Reads the texture associated with each draw position. */ (particle) => particle.texture)).toEqual([third, second, first]);
  emitter.destroy();
  expect(stage.children).toHaveLength(0);
  expect(source.destroyed).toBe(false);
});

it('limits acceleration and adds spin acceleration over elapsed time', /** Checks position and rotation after a frame in which speed reaches its cap. */ () => {
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], {
    ...baseConfig,
    acceleration: { x: 8, y: 0 },
    maxSpeed: 3,
    rotationSpeed: { min: 90, max: 90 },
    rotationAcceleration: 90,
  });
  emitter.update(0.5);

  const [particle] = particlesIn(stage);
  expect(particle.x).toBeCloseTo(0.75);
  expect(particle.rotation).toBeCloseTo(Math.PI * 0.3125);
  emitter.destroy();
});

it('interpolates speed and scale while respecting stepped alpha keys', /** Verifies continuous and stepped curves can drive the same particle. */ () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.5);
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], {
    ...baseConfig,
    speed: { start: 4, end: 8, minimumSpeedMultiplier: 0.5 },
    scale: { start: 1, end: 3 },
    alpha: { list: [{ time: 0, value: 1 }, { time: 0.25, value: 0.5 }, { time: 1, value: 0 }], isStepped: true },
    ease: [{ s: 0, cp: 0.5, e: 1 }],
  });
  emitter.update(0.75);

  const [particle] = particlesIn(stage);
  expect(particle.x).toBeCloseTo(3.09375);
  expect(particle.scaleX).toBeCloseTo(1.75);
  expect(particle.alpha).toBeCloseTo(0.5);
  emitter.destroy();
});

it('respects particle caps, emitter duration, and clearing a long frame gap', /** Simulates an inactive tab and checks that expired particles are discarded. */ () => {
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], {
    ...baseConfig,
    frequency: 0.05,
    emitterLifetime: 0.2,
    maxParticles: 2,
  });
  emitter.update(0.1);
  expect(particlesIn(stage)).toHaveLength(2);
  emitter.update(100);
  expect(particlesIn(stage)).toHaveLength(0);
  emitter.update(0.1);
  expect(particlesIn(stage)).toHaveLength(0);
  emitter.emit = true;
  emitter.update(0);
  expect(particlesIn(stage)).toHaveLength(1);
  emitter.destroy();
});

it('updates from the shared ticker when autoUpdate is enabled and removes its callback on unmount', /** Verifies that automatic emission registers and removes its ticker listener. */ () => {
  const ticker = new PIXI.Ticker();
  vi.spyOn(PIXI.Ticker, 'shared', 'get').mockReturnValue(ticker);
  const add = vi.spyOn(ticker, 'add');
  const remove = vi.spyOn(ticker, 'remove');
  const stage = new PIXI.Container();
  const view = render(
    <ParentContext.Provider value={{ parent: stage, x: 0, y: 0, top: 0, left: 0, width: 100, height: 100 }}>
      <PixiParticles config={{ ...baseConfig, autoUpdate: true }} />
    </ParentContext.Provider>,
  );

  const container = stage.children[0];
  expect(particlesIn(container)).toHaveLength(0);
  const callback = add.mock.calls[0][0];
  ticker.deltaMS = 100;
  callback(ticker);
  expect(particlesIn(container)).toHaveLength(1);
  view.unmount();
  expect(remove).toHaveBeenCalledWith(callback);
  ticker.destroy();
});

it('samples unordered texture art and suppresses rejected spawn attempts', /** Uses fixed random values to isolate rejection from texture selection. */ () => {
  const random = vi.spyOn(Math, 'random').mockReturnValueOnce(0.9).mockReturnValue(0.25);
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [PIXI.Texture.WHITE, PIXI.Texture.EMPTY], {
    ...baseConfig, particlesPerWave: 2, spawnChance: 0.5, blendMode: 'invalid-mode',
  });
  emitter.update(0);

  expect(random).toHaveBeenCalledTimes(3);
  expect(particlesIn(stage)).toHaveLength(1);
  expect(particlesIn(stage)[0].texture).toBe(PIXI.Texture.WHITE);
  expect(stage.children[0].blendMode).toBe('normal');
  emitter.destroy();
});

it('accepts a four-argument global ease and a single-argument property ease', /** Confirms global and property easing compose at a known lifetime position. */ () => {
  const stage = new PIXI.Container();
  const emitter = new ParticleEmitter(stage, [], {
    ...baseConfig,
    /** Keeps global progress linear using the legacy easing signature. */
    ease: (time, start, change, duration) => start + change * time / duration,
    alpha: {
      list: [{ time: 0, value: 1 }, { time: 1, value: 0 }],
      /** Applies a quadratic curve only to particle alpha. */
      ease: (time) => time ** 2,
    },
  });
  emitter.update(0.5);
  expect(particlesIn(stage)[0].alpha).toBeCloseTo(0.9375);
  emitter.destroy();
});

it('aligns accelerated particles with motion unless rotation is disabled', /** Compares the same acceleration with and without heading updates. */ () => {
  const stage = new PIXI.Container();
  const config = { ...baseConfig, acceleration: { x: 0, y: 3 } };
  const rotating = new ParticleEmitter(stage, [], config);
  rotating.update(0.5);
  expect(particlesIn(stage)[0].rotation).toBeCloseTo(Math.PI / 2);
  rotating.destroy();

  const fixed = new ParticleEmitter(stage, [], { ...config, noRotation: true });
  fixed.update(0.5);
  expect(particlesIn(stage)[0].rotation).toBe(0);
  fixed.destroy();
});
