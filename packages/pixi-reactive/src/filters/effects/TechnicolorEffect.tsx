import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { EffectProps } from '../../props';
import { EffectType } from '../../types';

/** Registers PixiJS's Technicolor film color preset. */
const TechnicolorEffect: React.FC<React.PropsWithChildren<EffectProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<EffectProps>(props);
  const { properties } = propsContext;
  const { multiply = true, enabled = true } = properties;
  const [id] = useState(/** Assigns a stable key for this effect's position in the matrix. */ () => v4());
  const { updateEffect, removeEffect } = useContext(EffectContext);

  useEffect(/** Publishes the current effect settings. */ () => {
    updateEffect({
      id,
      multiply,
      enabled,
      effect: EffectType.Technicolor
    });
  }, [id, multiply, enabled, updateEffect]);

  useEffect(/** Registers cleanup for this effect's matrix entry. */ () => {
    return /** Removes the entry when the effect unmounts. */ () => {
      removeEffect(id);
    };
  }, [id, removeEffect]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default TechnicolorEffect;
