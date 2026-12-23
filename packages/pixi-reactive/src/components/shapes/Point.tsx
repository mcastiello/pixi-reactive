import React, { useContext, useEffect, useState } from 'react';
import { PointsContext, PropsContext } from '../../contexts';
import { useId, usePropsContext } from '../../hooks';
import { Coords, PointProps } from '../../types';

/** Registers a positioned vertex with the surrounding path or polygon and removes it on unmount. */
const Point: React.FC<React.PropsWithChildren<PointProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PointProps>(props);
  const { properties } = propsContext;
  const { id, x, y } = properties;
  const pointId = useId(id);
  const { addPoint, removePoint } = useContext(PointsContext);
  const [point, setPoint] = useState<Coords>({ x, y });

  useEffect(/** Refreshes the stable coordinate value after either axis changes. */ () => {
    setPoint({ x, y });
  }, [x, y]);

  useEffect(/** Updates the vertex identified by this point's key. */ () => {
    addPoint(pointId, point);
  }, [point, pointId, addPoint]);

  useEffect(/** Registers removal for the vertex key. */ () => {
    return /** Removes the vertex from its path or polygon. */ () => {
      removePoint(pointId);
    };
  }, [pointId, removePoint]);

  return <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>;
};

export default Point;
