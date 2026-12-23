import { PropValue } from './GenericTypes';

/** A callback value that can be supplied or overridden through reactive properties. */
type Callback = (...args: any[]) => void;
export type PixiPropsValue = PropValue | Callback;
export type PixiProps = { [k in string]?: PixiPropsValue };
export type PixiPropUpdates = Map<string, PixiPropsValue>;

export type PropsContextType<T extends PixiProps> = {
  properties: T;
  /** Applies partial programmatic overrides to the declarative props. */
  updateProperties: (props: Partial<T>) => void;
};
