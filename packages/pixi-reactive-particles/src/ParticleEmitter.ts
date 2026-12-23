import { Container, Particle, ParticleContainer, Texture } from 'pixi.js';
import { blendMode, colorCurve, easing, numericCurve, radians, randomBetween, randomRange, spawnShape } from './particleConfig';
import type { ParticleEmitterConfig } from './props/PixiParticlesProps';

type ParticleState = {
  particle: Particle;
  batch: ParticleContainer<Particle>;
  age: number;
  lifetime: number;
  dx: number;
  dy: number;
  speedMultiplier: number;
  scaleMultiplier: number;
  velocityX: number;
  velocityY: number;
  spin: number;
};

/** Simulates a legacy emitter and draws its particles in native PixiJS batches. */
export class ParticleEmitter {
  private readonly alpha;
  private readonly scale;
  private readonly color;
  private readonly speed;
  private readonly spawn;
  private readonly ease;
  private readonly frequency;
  private readonly capacity;
  private readonly waveSize;
  private readonly spawnChance;
  private readonly minimumSpeed;
  private readonly minimumScale;
  private readonly rotationAcceleration;
  private readonly acceleration;
  private readonly maxSpeed;
  private readonly mode;
  private readonly origin;
  private readonly active: ParticleState[] = [];
  private readonly batches: ParticleContainer<Particle>[] = [];
  private elapsedToSpawn = 0;
  private remainingLife = 0;
  private textureIndex = 0;
  private emitting = false;
  private disposed = false;

  /** Compiles the configuration and adopts the supplied textures without taking ownership of them. */
  constructor(
    private readonly parent: Container,
    private readonly textures: Texture[],
    private readonly config: ParticleEmitterConfig,
  ) {
    this.alpha = numericCurve(config.alpha, 1);
    this.scale = numericCurve(config.scale, 1);
    this.color = colorCurve(config.color);
    this.speed = numericCurve(config.speed, 0);
    this.spawn = spawnShape(config);
    this.ease = easing(config.ease);
    this.frequency = config.frequency > 0 && Number.isFinite(config.frequency) ? config.frequency : 1;
    const capacity = config.maxParticles ?? 0;
    const waveSize = config.particlesPerWave ?? 1;
    this.capacity = capacity > 0 && Number.isFinite(capacity) ? Math.ceil(capacity) : 1000;
    this.waveSize = Number.isFinite(waveSize) ? Math.ceil(Math.max(1, waveSize)) : 1;
    this.spawnChance = config.spawnChance && config.spawnChance > 0 ? config.spawnChance : 1;
    this.minimumSpeed = config.minimumSpeedMultiplier || config.speed?.minimumSpeedMultiplier || 1;
    this.minimumScale = config.minimumScaleMultiplier || config.scale?.minimumScaleMultiplier || 1;
    this.rotationAcceleration = (config.rotationAcceleration ?? 0) * radians;
    this.acceleration = config.acceleration ?? { x: 0, y: 0 };
    this.maxSpeed = config.maxSpeed ?? 0;
    this.mode = blendMode(config.blendMode);
    this.origin = config.pos ?? { x: 0, y: 0 };
    this.emit = config.emit ?? true;
  }

  /** Starts or stops new emissions and resets the emission window. Existing particles keep ageing. */
  set emit(value: boolean) {
    this.emitting = value;
    this.remainingLife = this.config.emitterLifetime && this.config.emitterLifetime > 0 ? this.config.emitterLifetime : Infinity;
  }

  /** Advances the simulation by elapsed seconds and removes batches whose last particle has expired. */
  update(elapsed: number) {
    if (this.disposed || !Number.isFinite(elapsed) || elapsed < 0) return;

    // Compact the array in place so the frame loop allocates only when new particles spawn.
    let remaining = 0;
    for (const state of this.active) {
      if (state.age + elapsed >= state.lifetime) {
        state.batch.removeParticle(state.particle);
      } else {
        this.advance(state, elapsed);
        this.active[remaining++] = state;
      }
    }
    this.active.length = remaining;

    if (this.emitting && this.config.lifetime.max > 0) this.spawnParticles(elapsed);
    for (let index = this.batches.length - 1; index >= 0; index--) {
      const batch = this.batches[index];
      if (batch.particleChildren.length === 0) {
        batch.destroy();
        this.batches.splice(index, 1);
      }
    }
  }

  /** Detaches and disposes rendered batches while retaining textures owned by the canvas. */
  destroy() {
    this.disposed = true;
    for (const batch of this.batches) batch.destroy();
    this.batches.length = 0;
    this.active.length = 0;
  }

  /** Schedules waves at the configured interval and accounts for waves skipped at the particle limit. */
  private spawnParticles(elapsed: number) {
    this.elapsedToSpawn -= elapsed;
    // Drop waves that would already have expired after a long pause.
    const expiredWaves = Math.max(0, Math.ceil((-this.elapsedToSpawn - this.config.lifetime.max) / this.frequency));
    this.elapsedToSpawn += expiredWaves * this.frequency;
    this.remainingLife -= expiredWaves * this.frequency;

    while (this.elapsedToSpawn <= 0) {
      if (this.active.length >= this.capacity) {
        const unavailableWaves = 1 + Math.floor(-this.elapsedToSpawn / this.frequency);
        this.remainingLife -= unavailableWaves * this.frequency;
        this.elapsedToSpawn += unavailableWaves * this.frequency;
      } else {
        this.remainingLife -= this.frequency;
        if (this.remainingLife > 0) {
          const wave = Math.min(this.waveSize, this.capacity - this.active.length);
          for (let index = 0; index < wave; index++) this.createParticle(index, -this.elapsedToSpawn);
        }
        this.elapsedToSpawn += this.frequency;
      }
      if (this.remainingLife <= 0) {
        this.emitting = false;
        this.elapsedToSpawn = 0;
        break;
      }
    }
  }

  /** Samples a particle for its position within the wave and advances it to its age in the current frame. */
  private createParticle(waveIndex: number, age: number) {
    if (this.spawnChance < 1 && Math.random() >= this.spawnChance) return;
    const lifetime = randomRange(this.config.lifetime);
    if (age >= lifetime) return;

    const texture = this.selectTexture();
    const speedMultiplier = randomBetween(this.minimumSpeed, 1);
    const scaleMultiplier = this.scale.varies ? randomBetween(this.minimumScale, 1) : 1;
    const spin = randomRange(this.config.rotationSpeed) * radians;
    const spawn = this.spawn(waveIndex);
    const dx = Math.cos(spawn.direction);
    const dy = Math.sin(spawn.direction);
    const particle = new Particle({
      texture,
      anchorX: 0.5,
      anchorY: 0.5,
      x: this.origin.x + spawn.x,
      y: this.origin.y + spawn.y,
      rotation: this.config.noRotation ? 0 : spawn.direction,
    });
    const batch = this.batchFor(texture);
    if (this.config.addAtBack) batch.addParticleAt(particle, 0);
    else batch.addParticle(particle);

    const state = {
      particle, batch, age: 0, lifetime, dx, dy, speedMultiplier, scaleMultiplier, spin,
      velocityX: dx * this.speed.start * speedMultiplier,
      velocityY: dy * this.speed.start * speedMultiplier,
    };
    this.advance(state, age);
    this.active.push(state);
  }

  /** Selects a texture in configured order or at random, falling back while assets load. */
  private selectTexture() {
    if (!this.textures.length) return Texture.EMPTY;
    if (this.textures.length === 1) return this.textures[0];
    if (this.config.orderedArt) return this.textures[this.textureIndex++ % this.textures.length];
    return this.textures[Math.floor(Math.random() * this.textures.length)];
  }

  /** Extends a contiguous run of particles sharing one texture source so translucent particles keep their draw order. */
  private batchFor(texture: Texture) {
    const back = this.config.addAtBack;
    const current = back ? this.batches[0] : this.batches.at(-1);
    if (current?.texture?.source === texture.source) return current;

    const batch = new ParticleContainer<Particle>({
      texture,
      blendMode: this.mode,
      dynamicProperties: { position: true, rotation: true, vertex: true, color: true },
    });
    if (back) {
      this.parent.addChildAt(batch, 0);
      this.batches.unshift(batch);
    } else {
      this.parent.addChild(batch);
      this.batches.push(batch);
    }
    return batch;
  }

  /** Evaluates lifetime curves and integrates linear and angular motion for a single particle. */
  private advance(state: ParticleState, elapsed: number) {
    const { particle } = state;
    state.age += elapsed;
    const progress = this.ease(state.age / state.lifetime);
    particle.alpha = this.alpha.at(progress);
    particle.scaleX = particle.scaleY = this.scale.at(progress) * state.scaleMultiplier;
    particle.tint = this.color.at(progress);

    const oldX = state.velocityX;
    const oldY = state.velocityY;
    const isAccelerating = this.acceleration.x !== 0 || this.acceleration.y !== 0;
    if (this.speed.varies) {
      const speed = this.speed.at(progress) * state.speedMultiplier;
      state.velocityX = state.dx * speed;
      state.velocityY = state.dy * speed;
    } else if (isAccelerating) {
      state.velocityX += this.acceleration.x * elapsed;
      state.velocityY += this.acceleration.y * elapsed;
      const speed = Math.hypot(state.velocityX, state.velocityY);
      if (this.maxSpeed > 0 && speed > this.maxSpeed) {
        state.velocityX *= this.maxSpeed / speed;
        state.velocityY *= this.maxSpeed / speed;
      }
    }
    // Use the midpoint velocity for acceleration, including when the ending speed is clamped.
    const midpoint = isAccelerating && !this.speed.varies;
    particle.x += (midpoint ? (oldX + state.velocityX) / 2 : state.velocityX) * elapsed;
    particle.y += (midpoint ? (oldY + state.velocityY) / 2 : state.velocityY) * elapsed;

    if (this.rotationAcceleration || state.spin) {
      const endSpin = state.spin + this.rotationAcceleration * elapsed;
      particle.rotation += (state.spin + endSpin) / 2 * elapsed;
      state.spin = endSpin;
    } else if (isAccelerating && !this.config.noRotation) {
      particle.rotation = Math.atan2(state.velocityY, state.velocityX);
    }
  }
}
