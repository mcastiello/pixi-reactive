export type PointerContextType = {
  /** Horizontal position from the canvas's left edge in backing pixels. */
  x: number;
  /** Vertical position from the canvas's top edge in backing pixels. */
  y: number;
  over: boolean;
  selected: boolean;
};

export enum PointerContextActionType {
  UpdatePosition,
  EndOver,
  StartInteraction,
  EndInteraction
}
export type PointerContextAction =
  | { type: PointerContextActionType.UpdatePosition; x: number; y: number }
  | { type: Exclude<PointerContextActionType, PointerContextActionType.UpdatePosition> };
