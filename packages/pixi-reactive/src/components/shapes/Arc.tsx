import React, { useEffect, useState } from 'react';
import { PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { ArcType, Shapes } from '../../types';
import Shape from './Shape';

/** Draws a circular arc between two angles in radians around the supplied center. */
const Arc: React.FC<React.PropsWithChildren<ArcType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<ArcType>(props);
  const { properties } = propsContext;
  const { name, x, y, radius, startAngle, endAngle, anticlockwise = false } = properties;
  const [params, setParams] = useState([x, y, radius, startAngle, endAngle, anticlockwise ? 1 : 0]);

  useEffect(/** Updates the arc geometry when its center, angles, or winding change. */ () => {
    setParams([x, y, radius, startAngle, endAngle, anticlockwise ? 1 : 0]);
  }, [x, y, radius, startAngle, endAngle, anticlockwise]);

  return (
    <PropsContext.Provider value={propsContext}>
      <Shape name={name} type={Shapes.Arc} params={params}>
        {children}
      </Shape>
    </PropsContext.Provider>
  );
};

export default Arc;
