import React, { useState } from 'react';
import * as PIXI from 'pixi.js';
import { PropsContext } from '../contexts';
import { usePropsContext } from '../hooks';
import { PixiContainerProps } from '../props';
import { OwnedPixiDisplayObject as PixiDisplayObject } from './PixiDisplayObject';

/** Groups child display objects under a Pixi container and keeps the container's properties synchronized with React props. */
const PixiContainer: React.FC<React.PropsWithChildren<PixiContainerProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiContainerProps>(props);
  const { properties } = propsContext;
  const [container] = useState(/** Allocates one Pixi group per mounted React container. */ () => new PIXI.Container());

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiDisplayObject item={container} {...properties}>
        {children}
      </PixiDisplayObject>
    </PropsContext.Provider>
  );
};

export default PixiContainer;
