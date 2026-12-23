import { EventListener } from './EventTypes';

export type RenderingEventType = {
  /** Runs after mount and whenever the canvas animation frame changes. */
  onUpdate?: () => void;
  /** Runs after mount and whenever the canvas render identifier changes. */
  onAfterRender?: () => void;
  /** Receives the latest canvas rendering dimensions in pixels. */
  onResize?: (size: { width: number; height: number }) => void;
}

export type GenericHtmlEventType = {
  /** Handles a mouse button press over the target. */
  onMouseDown?: EventListener;
  /** Handles mouse movement over the target. */
  onMouseMove?: EventListener;
  /** Handles the mouse leaving the target. */
  onMouseOut?: EventListener;
  /** Handles the mouse entering the target. */
  onMouseOver?: EventListener;
  /** Handles a mouse release over the target. */
  onMouseUp?: EventListener;
  /** Handles cancellation of the pointer interaction. */
  onPointerCancel?: EventListener;
  /** Handles a mouse, pen, or touch pointer press over the target. */
  onPointerDown?: EventListener;
  /** Handles pointer movement over the target. */
  onPointerMove?: EventListener;
  /** Handles a pointer leaving the target. */
  onPointerOut?: EventListener;
  /** Handles a pointer entering the target. */
  onPointerOver?: EventListener;
  /** Handles a pointer release over the target. */
  onPointerUp?: EventListener;
  /** Handles cancellation of the touch interaction. */
  onTouchCancel?: EventListener;
  /** Handles a touch release over the target. */
  onTouchEnd?: EventListener;
  /** Handles touch movement over the target. */
  onTouchMove?: EventListener;
  /** Handles a touch starting over the target. */
  onTouchStart?: EventListener;
}

export type GenericEventType = GenericHtmlEventType & RenderingEventType & {
  /** Handles a primary mouse click on the display object. */
  onClick?: EventListener;
  /** Handles a mouse release outside the display object after a press on it. */
  onMouseUpOutside?: EventListener;
  /** Handles a completed pointer tap on the display object. */
  onPointerTap?: EventListener;
  /** Handles a pointer release outside the display object after a press on it. */
  onPointerUpOutside?: EventListener;
  /** Handles a removed-from lifecycle event emitted by the display object. */
  onRemovedFrom?: EventListener;
  /** Handles a completed secondary mouse click on the display object. */
  onRightClick?: EventListener;
  /** Handles a secondary mouse button press over the display object. */
  onRightDown?: EventListener;
  /** Handles a secondary mouse button release over the display object. */
  onRightUp?: EventListener;
  /** Handles a secondary mouse button release outside the display object after a press on it. */
  onRightUpOutside?: EventListener;
  /** Handles a completed touch tap on the display object. */
  onTap?: EventListener;
  /** Handles a touch release outside the display object after a touch starting on it. */
  onTouchEndOutside?: EventListener;
  /** Handles the display object being attached to a parent. */
  onAdded?: EventListener;
  /** Handles the display object being detached from its parent. */
  onRemoved?: EventListener;
  /** Handles another display object being attached as a child. */
  onChildAdded?: EventListener;
};
