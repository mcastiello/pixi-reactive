import * as PIXI from 'pixi.js';
import React, { useContext, useEffect, useMemo, useReducer, useState } from 'react';
import { defaultParentContext, ParentContext, PropsContext, RenderingContext } from '../contexts';
import { useId, usePropsContext, useTextureUpdate } from '../hooks';
import { PixiRenderTextureProps } from '../props';

/** Renders a child Pixi scene offscreen at the requested size and supplies the resulting texture to the enclosing sprite or shape. */
const PixiRenderTexture: React.FC<React.PropsWithChildren<PixiRenderTextureProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiRenderTextureProps>(props);
  const { name, width, height } = propsContext.properties;
  const { getTexture, update: parentUpdate, renderId } = useContext(RenderingContext);
  const textureId = useId(name);
  const [stage] = useState(/** Creates the offscreen container once per component instance. */ () => new PIXI.Container());
  const [texture, setTexture] = useState<PIXI.RenderTexture>();
  const [revision, update] = useReducer(/** Advances the revision when the offscreen scene changes. */ (current: number) => current + 1, 0);
  const parentContext = useMemo(/** Publishes coordinates local to the offscreen texture. */ () => ({
    ...defaultParentContext,
    parent: stage,
    width,
    height,
  }), [stage, width, height]);

  useEffect(/** Renders the current child scene and invalidates the enclosing canvas. */ () => {
    // The texture generator changes when the asynchronous renderer becomes ready.
    const next = getTexture(stage, width, height);
    if (next) {
      next.label = textureId;
      setTexture(next);
      parentUpdate();
    }
  }, [getTexture, stage, width, height, revision, textureId, parentUpdate]);

  useTextureUpdate(texture);

  return (
    <RenderingContext.Provider value={{ stage, width, height, renderId, update, getTexture }}>
      <ParentContext.Provider value={parentContext}>
        <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>
      </ParentContext.Provider>
    </RenderingContext.Provider>
  );
};

export default PixiRenderTexture;
