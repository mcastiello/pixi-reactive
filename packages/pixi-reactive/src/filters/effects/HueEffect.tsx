import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { HueEffectProps } from '../../props';
import { EffectType } from '../../types';

/** Registers a color-matrix step that rotates the image hue by the configured number of degrees. */
const HueEffect: React.FC<React.PropsWithChildren<HueEffectProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<HueEffectProps>(props);
  const { properties } = propsContext;
  const { multiply = true, enabled = true, rotation = 0 } = properties;
  const [id] = useState(/** Assigns a stable key for this effect's position in the matrix. */ () => v4());
  const { updateEffect, removeEffect } = useContext(EffectContext);

  useEffect(/** Publishes the current effect settings. */ () => {
    updateEffect({
      id,
      multiply,
      enabled,
      effect: EffectType.Hue,
      params: [rotation]
    });
  }, [id, multiply, enabled, updateEffect, rotation]);

  useEffect(/** Registers cleanup for this effect's matrix entry. */ () => {
    return /** Removes the entry when the effect unmounts. */ () => {
      removeEffect(id);
    };
  }, [id, removeEffect]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default HueEffect;
