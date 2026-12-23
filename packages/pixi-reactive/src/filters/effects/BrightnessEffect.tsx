import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { AmountValueEffect, BrightnessEffectProps } from '../../props';
import { EffectType } from '../../types';

/** Registers a color-matrix step that scales brightness by the configured amount. */
const BrightnessEffect: React.FC<React.PropsWithChildren<BrightnessEffectProps>> = ({ children, ...props }) => {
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
      effect: EffectType.Brightness,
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

export default BrightnessEffect;
