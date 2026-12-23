import React, { useEffect, useEffectEvent, useState } from 'react';
import * as PIXI from 'pixi.js';
import { useId, useTextureUpdate } from '../hooks';
import { PixiTextureProps } from '../props';

/** Loads an image through the Pixi asset cache and publishes the texture to the enclosing sprite or shape. */
const PixiTexture: React.FC<React.PropsWithChildren<PixiTextureProps>> = ({ name, src, onLoad, children }) => {
  const [texture, setTexture] = useState<PIXI.Texture | undefined>();
  const textureId = useId(name);

  /** Calls the latest completion handler when the current request successfully loads. */
  const reportLoad = useEffectEvent(() => onLoad?.());

  useEffect(/** Starts the current texture request and tracks its relevance. */ () => {
    if (!src) return;

    let active = true;
    void PIXI.Assets.load<PIXI.Texture>(src).then(/** Publishes the resolved texture if the request is still current. */ (loadedTexture) => {
      if (active) {
        setTexture(loadedTexture);
        reportLoad();
      }
    }).catch(/** Reports failures for the active texture request. */ (error: unknown) => {
      if (active) console.error(`Unable to load PixiJS texture ${src}.`, error);
    });

    return /** Leaves later resolutions of this request inactive. */ () => {
      active = false;
    };
  }, [src]);

  useEffect(/** Applies the caller's label to the resolved texture. */ () => {
    if (texture) texture.label = textureId;
  }, [texture, textureId]);

  useTextureUpdate(texture);

  return <>{children}</>;
};

export default PixiTexture;
