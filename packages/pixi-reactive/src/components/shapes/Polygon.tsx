import React from 'react';
import { usePointsContext, usePropsContext } from '../../hooks';
import { PointsContext, PropsContext } from '../../contexts';
import { ShapeGenericType, Shapes } from '../../types';
import Shape from './Shape';

const noParams: number[] = [];

/** Joins child points in registration order and closes the last edge back to the first point. */
const Polygon: React.FC<React.PropsWithChildren<ShapeGenericType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<ShapeGenericType>(props);
  const { properties } = propsContext;
  const { name } = properties;
  const pointsContext = usePointsContext();
  const { points } = pointsContext;

  return (
    <PropsContext.Provider value={propsContext}>
      <PointsContext.Provider value={pointsContext}>
        <Shape name={name} type={Shapes.Polygon} params={noParams} points={points}>
          {children}
        </Shape>
      </PointsContext.Provider>
    </PropsContext.Provider>
  );
};

export default Polygon;
