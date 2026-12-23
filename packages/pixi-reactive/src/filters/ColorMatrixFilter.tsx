import * as PIXI from 'pixi.js';
import React, { useCallback, useContext, useEffect, useReducer } from 'react';
import { useFilter, useFilterProps, usePropsContext } from '../hooks';
import { AlphaFilterProps } from '../props';
import { EffectContext, PropsContext, RenderingContext } from '../contexts';
import PixiFilter from './PixiFilter';
import { EffectAction, EffectActionType, EffectState, EffectType, EffectValue } from '../types';

/**
 * Rebuilds the filter matrix from identity by applying enabled effects in registration order.
 * @param filter - Pixi filter that receives the composed matrix.
 * @param state - Effect definitions and their ordered identifiers.
 */
const updateColorMatrix = (filter: PIXI.ColorMatrixFilter, state: EffectState) => {
  filter.reset();
  state.effects.forEach(/** Applies an enabled effect to the matrix at its registered position. */ (id) => {
    const effectData = state.effectMap.get(id);

    if (effectData) {
      const { params = [], multiply = true, enabled = true } = effectData;

      if (!enabled) return;

      switch (effectData.effect) {
        case EffectType.BlackAndWhite:
          filter.blackAndWhite(multiply);
          break;
        case EffectType.Brightness:
          filter.brightness(params[0], multiply);
          break;
        case EffectType.Browni:
          filter.browni(multiply);
          break;
        case EffectType.ColorTone:
          filter.colorTone(params[0], params[1], params[2], params[3], multiply);
          break;
        case EffectType.Contrast:
          filter.contrast(params[0], multiply);
          break;
        case EffectType.Desaturate:
          filter.desaturate();
          break;
        case EffectType.GreyScale:
          filter.greyscale(params[0], multiply);
          break;
        case EffectType.Hue:
          filter.hue(params[0], multiply);
          break;
        case EffectType.Kodachrome:
          filter.kodachrome(multiply);
          break;
        case EffectType.Lsd:
          filter.lsd(multiply);
          break;
        case EffectType.Negative:
          filter.negative(multiply);
          break;
        case EffectType.Night:
          filter.night(params[0], multiply);
          break;
        case EffectType.Polaroid:
          filter.polaroid(multiply);
          break;
        case EffectType.Predator:
          filter.predator(params[0], multiply);
          break;
        case EffectType.Saturate:
          filter.saturate(params[0], multiply);
          break;
        case EffectType.Sepia:
          filter.sepia(multiply);
          break;
        case EffectType.Technicolor:
          filter.technicolor(multiply);
          break;
        case EffectType.ToBGR:
          filter.toBGR(multiply);
          break;
        case EffectType.Vintage:
          filter.vintage(multiply);
          break;
      }
    }
  });
};

/** Composes nested color effects into one Pixi filter so each matrix is applied in registration order. */
const ColorMatrixFilter: React.FC<React.PropsWithChildren<AlphaFilterProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<AlphaFilterProps>(props);
  const { properties } = propsContext;
  const filter = useFilter(/** Allocates one shared matrix filter for the nested effects. */ () => new PIXI.ColorMatrixFilter());
  const { update } = useContext(RenderingContext);
  const { alpha = 1 } = properties;

  /** Maintains effect order on updates and removes both the slot and the associated definition on removal. */
  const reducer = useCallback((state: EffectState, action: EffectAction): EffectState => {
    const { id } = action.value;
    let index, effects;

    switch (action.type) {
      case EffectActionType.UpdateEffect:
        effects = [...state.effects];
        if (action.value.effect !== undefined) {
          index = state.effects.indexOf(id);
          state.effectMap.set(id, action.value);

          if (index < 0) {
            effects.push(id);
          }
          return {
            ...state,
            effects
          };
        } else {
          return state;
        }
      case EffectActionType.RemoveEffect:
        index = state.effects.indexOf(id);
        if (index >= 0) {
          effects = [...state.effects];
          effects.splice(index, 1);
          state.effectMap.delete(id);
          return {
            ...state,
            effects
          };
        } else {
          return state;
        }
    }
  }, []);

  const [state, dispatch] = useReducer(reducer, {
    effects: [],
    effectMap: new Map()
  });

  /** Adds an effect at the end of the sequence or replaces its settings in its existing slot. */
  const updateEffect = useCallback((value: EffectValue) => {
    dispatch({ type: EffectActionType.UpdateEffect, value });
  }, []);
  /** Removes the effect registered under the supplied identifier. */
  const removeEffect = useCallback((id: string) => {
    dispatch({
      type: EffectActionType.RemoveEffect,
      value: {
        id
      }
    });
  }, []);

  useFilterProps(filter, {
    alpha
  });

  useEffect(/** Rebuilds the matrix and redraws after the effect list changes. */ () => {
    updateColorMatrix(filter, state);
    update();
  }, [filter, state, update]);

  return (
    <PropsContext.Provider value={propsContext}>
      <PixiFilter item={filter} {...properties}>
        <EffectContext.Provider value={{ updateEffect, removeEffect }}>{children}</EffectContext.Provider>
      </PixiFilter>
    </PropsContext.Provider>
  );
};

export default ColorMatrixFilter;
