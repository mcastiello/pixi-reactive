import React, { useEffect, useState } from 'react';
import { PropsContext } from '../../contexts';
import { usePropsContext } from '../../hooks';
import { BezierCurveType, Shapes } from '../../types';
import Shape from './Shape';

/** Adds a cubic Bézier segment with two control points and explicit start and end coordinates. */
const BezierCurve: React.FC<React.PropsWithChildren<BezierCurveType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<BezierCurveType>(props);
  const { properties } = propsContext;
  const { name, xFrom = 0, yFrom = 0, xTo, yTo, controlX, controlY, controlX2, controlY2 } = properties;
  const [params, setParams] = useState([xFrom, yFrom, xTo, yTo, controlX, controlY, controlX2, controlY2]);

  useEffect(/** Rebuilds the cubic segment parameters when its endpoints or controls move. */ () => {
    setParams([xFrom, yFrom, xTo, yTo, controlX, controlY, controlX2, controlY2]);
  }, [xFrom, yFrom, xTo, yTo, controlX, controlY, controlX2, controlY2]);

  return (
    <PropsContext.Provider value={propsContext}>
      <Shape name={name} type={Shapes.BezierCurve} params={params}>
        {children}
      </Shape>
    </PropsContext.Provider>
  );
};

export default BezierCurve;
