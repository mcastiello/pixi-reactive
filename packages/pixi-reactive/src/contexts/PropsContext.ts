import React from 'react';
import { PixiProps, PropsContextType } from '../types';

const defaultPropsContext: PropsContextType<PixiProps> = {
  properties: {},
  /** Accepts partial updates as a no-op without an owning component's props provider. */
  updateProperties: () => null
};

export const PropsContext = React.createContext(defaultPropsContext);
