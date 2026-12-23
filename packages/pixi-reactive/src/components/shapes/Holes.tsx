import React, { useCallback, useContext, useEffect, useMemo, useReducer } from 'react';
import { GraphicsContext, ShapeStyleContext } from '../../contexts';
import { DrawShapeDefinition, ShapeType } from '../../types';

/** Tracks the latest geometry for each cutout while preserving its drawing order. */
const holesReducer = (state: ReadonlyMap<string, ShapeType>, [id, shape]: [string, ShapeType?]) => {
  const next = new Map(state);
  if (shape) next.set(id, shape);
  else next.delete(id);
  return next;
};

/** Registers child shapes as cutouts belonging to the enclosing shape. */
const Holes: React.FC<React.PropsWithChildren> = ({ children }) => {
  const [holeState, updateHoles] = useReducer(holesReducer, new Map<string, ShapeType>());
  const { setHoles } = useContext(ShapeStyleContext);
  const holes = useMemo(/** Returns the cutouts in drawing order. */ () => Array.from(holeState.values()), [holeState]);

  /** Takes only the geometry from a child, since the containing shape owns the style. */
  const addHole = useCallback(
    ({ id, type, params, points }: DrawShapeDefinition) => updateHoles([id, { type, params, points }]),
    []
  );
  /** Drops the cutout owned by a child that has unmounted. */
  const removeHole = useCallback((id: string) => updateHoles([id]), []);

  useEffect(/** Updates the cutouts used by the enclosing shape. */ () => {
    setHoles(holes);
    return /** Clears its cutouts when the provider is removed. */ () => { setHoles(undefined); };
  }, [holes, setHoles]);

  return <GraphicsContext.Provider value={{ drawShape: addHole, removeShape: removeHole }}>{children}</GraphicsContext.Provider>;
};

export default Holes;
