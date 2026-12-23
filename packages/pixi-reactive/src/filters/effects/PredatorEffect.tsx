import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { AmountValueEffect, PredatorEffectProps } from '../../props';
import { EffectType } from '../../types';

/** Registers PixiJS's thermal-style color preset with the configured intensity. */
const PredatorEffect: React.FC<React.PropsWithChildren<PredatorEffectProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<AmountValueEffect>(props);
  const { properties } = propsContext;
  const { multiply = true, enabled = true, amount = 0.5 } = properties;
  const [id] = useState(/** Assigns a stable key for this effect's position in the matrix. */ () => v4());
  const { updateEffect, removeEffect } = useContext(EffectContext);

  useEffect(/** Publishes the current effect settings. */ () => {
    updateEffect({
      id,
      multiply,
      enabled,
      effect: EffectType.Predator,
      params: [amount]
    });
  }, [id, multiply, enabled, updateEffect, amount]);

  useEffect(/** Registers cleanup for this effect's matrix entry. */ () => {
    return /** Removes the entry when the effect unmounts. */ () => {
      removeEffect(id);
    };
  }, [id, removeEffect]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default PredatorEffect;
