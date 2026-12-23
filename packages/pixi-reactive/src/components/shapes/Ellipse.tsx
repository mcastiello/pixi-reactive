import React, { useEffect, useState } from 'react';
import { PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { EllipseType, Shapes } from '../../types';
import Shape from './Shape';

/** Draws an ellipse whose width and height props specify its horizontal and vertical radii. */
const Ellipse: React.FC<React.PropsWithChildren<EllipseType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<EllipseType>(props);
  const { properties } = propsContext;
  const { name, x, y, width, height } = properties;
  const [params, setParams] = useState([x, y, width, height]);

  useEffect(/** Updates the ellipse center and its two radii. */ () => {
    setParams([x, y, width, height]);
  }, [x, y, width, height]);

  return (
    <PropsContext.Provider value={propsContext}>
      <Shape name={name} type={Shapes.Ellipse} params={params}>
        {children}
      </Shape>
    </PropsContext.Provider>
  );
};

export default Ellipse;
