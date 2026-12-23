export enum EffectType {
  BlackAndWhite,
  Brightness,
  Browni,
  ColorTone,
  Contrast,
  Desaturate,
  GreyScale,
  Hue,
  Kodachrome,
  Lsd,
  Negative,
  Night,
  Polaroid,
  Predator,
  Saturate,
  Sepia,
  Technicolor,
  ToBGR,
  Vintage
}

export enum EffectActionType {
  UpdateEffect,
  RemoveEffect
}

export type EffectValue = {
  id: string;
  multiply?: boolean;
  effect?: EffectType;
  params?: number[];
  enabled?: boolean;
};

export type EffectAction = {
  type: EffectActionType;
  value: EffectValue;
};

export type EffectState = {
  effects: string[];
  effectMap: Map<string, EffectValue>;
};

export type EffectContextType = {
  /** Registers a color effect or replaces its settings in the existing application slot. */
  updateEffect: (value: EffectValue) => void;
  /** Removes the color effect identified by the given ID. */
  removeEffect: (id: string) => void;
};
