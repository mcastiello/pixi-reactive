import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { EffectProps } from '../../props';
import { EffectType } from '../../types';

/** Registers a color-matrix step that removes color saturation while preserving tonal variation. */
const DesaturateEffect: React.FC<React.PropsWithChildren<EffectProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<EffectProps>(props);
  const { properties } = propsContext;
  const { enabled = true } = properties;
  const [id] = useState(/** Assigns a stable key for this effect's position in the matrix. */ () => v4());
  const { updateEffect, removeEffect } = useContext(EffectContext);

  useEffect(/** Publishes the current effect settings. */ () => {
    updateEffect({
      id,
      multiply: false,
      enabled,
      effect: EffectType.Desaturate
    });
  }, [id, enabled, updateEffect]);

  useEffect(/** Registers cleanup for this effect's matrix entry. */ () => {
    return /** Removes the entry when the effect unmounts. */ () => {
      removeEffect(id);
    };
  }, [id, removeEffect]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default DesaturateEffect;
