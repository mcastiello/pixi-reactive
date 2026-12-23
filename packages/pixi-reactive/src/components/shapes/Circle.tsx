import React, { useEffect, useState } from 'react';
import { PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { CircleType, Shapes } from '../../types';
import Shape from './Shape';

/** Draws a circle centered at `(x, y)` with the supplied radius. */
const Circle: React.FC<React.PropsWithChildren<CircleType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<CircleType>(props);
  const { properties } = propsContext;
  const { name, x, y, radius } = properties;
  const [params, setParams] = useState([x, y, radius]);

  useEffect(/** Publishes updated center coordinates and radius. */ () => {
    setParams([x, y, radius]);
  }, [x, y, radius]);

  return (
    <PropsContext.Provider value={propsContext}>
      <Shape name={name} type={Shapes.Circle} params={params}>
        {children}
      </Shape>
    </PropsContext.Provider>
  );
};

export default Circle;
