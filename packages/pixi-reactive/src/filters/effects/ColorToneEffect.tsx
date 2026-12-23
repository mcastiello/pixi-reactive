import React, { useContext, useEffect, useState } from 'react';
import { v4 } from 'uuid';
import { EffectContext, PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { ColorToneProps } from '../../props';
import { EffectType } from '../../types';

/** Registers a color-matrix step that tones highlights and shadows toward the supplied light and dark colors. */
const ColorToneEffect: React.FC<React.PropsWithChildren<ColorToneProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<ColorToneProps>(props);
  const { properties } = propsContext;
  const { multiply = true, enabled = true, desaturation, toned, lightColor, darkColor } = properties;
  const [id] = useState(/** Assigns a stable key for this effect's position in the matrix. */ () => v4());
  const { updateEffect, removeEffect } = useContext(EffectContext);

  useEffect(/** Publishes the current effect settings. */ () => {
    updateEffect({
      id,
      multiply,
      enabled,
      effect: EffectType.ColorTone,
      params: [desaturation, toned, lightColor, darkColor]
    });
  }, [id, multiply, enabled, updateEffect, desaturation, toned, lightColor, darkColor]);

  useEffect(/** Registers cleanup for this effect's matrix entry. */ () => {
    return /** Removes the entry when the effect unmounts. */ () => {
      removeEffect(id);
    };
  }, [id, removeEffect]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default ColorToneEffect;
