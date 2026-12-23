import {
  PixiDisplayObject,
  AnimationContext,
  TextureContext,
  useElement,
  usePropsContext,
  PropsContext,
  RenderingContext
} from '@mcastiello/pixi-reactive';
import React, { type PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';
import * as PIXI from 'pixi.js';
import { ParticleEmitter } from '../ParticleEmitter';
import { PixiParticlesProps } from '../props';
import { PixiParticlesBasicProps } from '../props/PixiParticlesProps';

/** Mounts a native particle emitter within the current Pixi canvas and resolves its textures by name. */
const PixiParticles: React.FC<PropsWithChildren<PixiParticlesProps>> = ({ children: _children, config, ...props }) => {
  const propsContext = usePropsContext<PixiParticlesBasicProps>(props);
  const { properties } = propsContext;
  const element = useElement(new PIXI.Container());
  const { textures: textureContext } = useContext(TextureContext);
  const { frameId, elapsed } = useContext(AnimationContext);
  const { update } = useContext(RenderingContext);
  const [emitter, setEmitter] = useState<ParticleEmitter>();
  const { textures, emit = true } = properties;

  const textureList = useMemo(/** Resolves the current texture names as assets become available. */ () => {
    const textureIds = textures?.split(/\s+/) || [];
    return textureIds
      .map(/** Looks up a texture name in the canvas asset map. */ (id) => textureContext[id])
      .filter(/** Keeps loaded textures and skips missing entries and atlas name lists. */ (texture) => texture instanceof PIXI.Texture);
  }, [textures, textureContext]);

  useEffect(/** Rebuilds the emitter when its configuration or resolved textures change. */ () => {
    const nextEmitter = new ParticleEmitter(element, textureList, config);
    setEmitter(nextEmitter);
    return /** Clears particles and detaches the old batches. */ () => nextEmitter.destroy();
  }, [element, textureList, config]);

  useEffect(/** Applies emission changes without rebuilding or clearing existing particles. */ () => {
    if (emitter) {
      emitter.emit = emit;
    }
  }, [emitter, emit]);

  useEffect(/** Advances manually driven emitters on each canvas frame. */ () => {
    if (emitter && !config.autoUpdate) {
      emitter.update(elapsed * 0.001);
      update();
    }
  }, [emitter, frameId, elapsed, update, config.autoUpdate]);

  useEffect(/** Registers a shared ticker callback for automatic emission. */ () => {
    if (!emitter || !config.autoUpdate) return;
    /** Drives automatic emitters from Pixi's shared ticker using elapsed seconds. */
    const advance = (ticker: PIXI.Ticker) => {
      emitter.update(ticker.deltaMS * 0.001);
      update();
    };
    PIXI.Ticker.shared.add(advance);
    return /** Stops ticker callbacks when the emitter is swapped or unmounted. */ () => { PIXI.Ticker.shared.remove(advance); };
  }, [emitter, config.autoUpdate, update]);

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiDisplayObject item={element} {...properties} />
    </PropsContext.Provider>
  );
};

export default PixiParticles;
