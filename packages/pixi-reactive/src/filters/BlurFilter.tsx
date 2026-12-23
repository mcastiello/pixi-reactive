import * as PIXI from 'pixi.js';
import React from 'react';
import { PropsContext } from '../contexts';
import { useFilter, useFilterProps, usePropsContext } from '../hooks';
import { BlurFilterProps } from '../props';
import PixiFilter from './PixiFilter';

/** Applies a Gaussian blur to the enclosing display object with independent horizontal and vertical strengths. */
const BlurFilter: React.FC<React.PropsWithChildren<BlurFilterProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<BlurFilterProps>(props);
  const { properties } = propsContext;
  const filter = useFilter(/** Allocates a blur filter with legacy pass strength distribution. */ () => new PIXI.BlurFilter({ legacy: true }));
  const { blur = 2, blurX = 2, blurY = 2, quality = 1, repeatEdgePixels = false } = properties;

  useFilterProps(filter, {
    blur,
    blurX,
    blurY,
    quality,
    repeatEdgePixels
  });

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiFilter item={filter} {...properties}>
        {children}
      </PixiFilter>
    </PropsContext.Provider>
  );
};

export default BlurFilter;
