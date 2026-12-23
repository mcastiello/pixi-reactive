import * as PIXI from 'pixi.js';
import React from 'react';
import { PropsContext } from '../contexts';
import { useFilter, useFilterProps, usePropsContext } from '../hooks';
import { AlphaFilterProps } from '../props';
import PixiFilter from './PixiFilter';

/** Applies a single alpha multiplier to the rendered output of the enclosing display object. */
const AlphaFilter: React.FC<React.PropsWithChildren<AlphaFilterProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<AlphaFilterProps>(props);
  const { properties } = propsContext;
  const filter = useFilter(/** Allocates the Pixi filter that applies overall output opacity. */ () => new PIXI.AlphaFilter());
  const { alpha = 1 } = properties;

  useFilterProps(filter, {
    alpha
  });

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiFilter item={filter} {...properties}>
        {children}
      </PixiFilter>
    </PropsContext.Provider>
  );
};

export default AlphaFilter;
