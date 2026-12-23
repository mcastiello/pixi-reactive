import * as PIXI from 'pixi.js';
import React, { useCallback, useContext, useEffect, useReducer, useState } from 'react';
import { GraphicsContext, PropsContext, RenderingContext } from '../contexts';
import { useGraphicsProps, usePropsContext } from '../hooks';
import { PixiGraphicsProps } from '../props';
import {
  BlendModes,
  DrawShapeDefinition,
  LineDefinition,
  ShapeAction,
  ShapeActionType,
  Shapes,
  ShapeType
} from '../types';
import { OwnedPixiDisplayObject as PixiDisplayObject } from './PixiDisplayObject';

/** Appends shape geometry and returns the endpoint for a following path segment. */
const drawShape = (definition: ShapeType, path: PIXI.GraphicsPath, point?: PIXI.Point) => {
  let lastPoint = point;

  switch (definition.type) {
    case Shapes.Path:
      if (definition.points && definition.points.length > 1) {
        if (!lastPoint || lastPoint.x !== definition.points[0].x || lastPoint.y !== definition.points[0].y) {
          path.moveTo(definition.points[0].x, definition.points[0].y);
        }
        for (let i = 1; i < definition.points.length; i++) {
          path.lineTo(definition.points[i].x, definition.points[i].y);
        }
        lastPoint = definition.points[definition.points.length - 1];
      }
      break;
    case Shapes.Circle:
      path.circle(definition.params[0], definition.params[1], definition.params[2]);
      break;
    case Shapes.Arc:
      path.arc(
        definition.params[0],
        definition.params[1],
        definition.params[2],
        definition.params[3],
        definition.params[4],
        !!definition.params[5]
      );
      break;
    case Shapes.BezierCurve:
      if (!lastPoint || lastPoint.x !== definition.params[0] || lastPoint.y !== definition.params[1]) {
        path.moveTo(definition.params[0], definition.params[1]);
      }
      path.bezierCurveTo(
        definition.params[4],
        definition.params[5],
        definition.params[6],
        definition.params[7],
        definition.params[2],
        definition.params[3]
      );
      lastPoint = new PIXI.Point(definition.params[2], definition.params[3]);
      break;
    case Shapes.ArcCurve:
      if (!lastPoint || lastPoint.x !== definition.params[0] || lastPoint.y !== definition.params[1]) {
        path.moveTo(definition.params[0], definition.params[1]);
      }
      path.arcTo(definition.params[4], definition.params[5], definition.params[2], definition.params[3], definition.params[6]);
      lastPoint = new PIXI.Point(definition.params[2], definition.params[3]);
      break;
    case Shapes.QuadraticCurve:
      if (!lastPoint || lastPoint.x !== definition.params[0] || lastPoint.y !== definition.params[1]) {
        path.moveTo(definition.params[0], definition.params[1]);
      }
      path.quadraticCurveTo(definition.params[4], definition.params[5], definition.params[2], definition.params[3]);
      lastPoint = new PIXI.Point(definition.params[2], definition.params[3]);
      break;
    case Shapes.Ellipse:
      path.ellipse(definition.params[0], definition.params[1], definition.params[2], definition.params[3]);
      break;
    case Shapes.Rect:
      path.rect(definition.params[0], definition.params[1], definition.params[2], definition.params[3]);
      break;
    case Shapes.Polygon:
      if (definition.points) {
        path.poly(definition.points);
      }
      break;
    case Shapes.RoundedRect:
      path.roundRect(
        definition.params[0],
        definition.params[1],
        definition.params[2],
        definition.params[3],
        definition.params[4]
      );
      break;
    case Shapes.Star:
      path.star(
        definition.params[0],
        definition.params[1],
        definition.params[2],
        definition.params[3],
        definition.params[4],
        definition.params[5]
      );
      break;
  }

  return lastPoint;
};

const connectedShapes = new Set([Shapes.Path, Shapes.ArcCurve, Shapes.BezierCurve, Shapes.QuadraticCurve]);

/** Strokes the outer path and any hole outlines using the same width and texture coordinates. */
const strokePath = (graphics: PIXI.Graphics, path: PIXI.GraphicsPath, line: LineDefinition, holes?: PIXI.GraphicsPath) => {
  const { texture, matrix, native, ...style } = line;
  if (!path.instructions.length || style.width === 0) return;

  graphics.beginPath().path(path);
  if (holes) graphics.path(holes);
  graphics.stroke({
    ...style,
    pixelLine: native,
    ...(texture && { texture, matrix, textureSpace: 'global' }),
  });
};

/** Rebuilds the Pixi drawing instructions in shape registration order. */
const updateGraphics = (graphics: PIXI.Graphics, shapes: ReadonlyMap<string, DrawShapeDefinition>) => {
  let pendingPath = new PIXI.GraphicsPath();
  let pendingLine: LineDefinition | undefined;
  let lastPoint: PIXI.Point | undefined;
  graphics.clear();

  /** Commits the shared stroke and clears state for the next drawing command. */
  const finishPath = () => {
    if (pendingLine) strokePath(graphics, pendingPath, pendingLine);
    pendingPath = new PIXI.GraphicsPath();
    pendingLine = undefined;
    lastPoint = undefined;
  };

  for (const definition of shapes.values()) {
    const { fill, line, holes } = definition;
    if (connectedShapes.has(definition.type) && !fill && !holes?.length) {
      // Consecutive segments can share the stroke of the first segment.
      if (line) {
        finishPath();
        pendingLine = line;
      }
      lastPoint = drawShape(definition, pendingPath, lastPoint);
      continue;
    }

    finishPath();
    const path = new PIXI.GraphicsPath();
    drawShape(definition, path);
    if (!path.instructions.length) continue;

    let holePath: PIXI.GraphicsPath | undefined;
    if (holes?.length) {
      holePath = new PIXI.GraphicsPath();
      let holePoint: PIXI.Point | undefined;
      for (const hole of holes) holePoint = drawShape(hole, holePath, holePoint);
    }

    if (fill) {
      const { color, alpha, texture, matrix } = fill;
      graphics.beginPath().path(path).fill({ color, alpha, ...(texture && { texture, matrix, textureSpace: 'global' }) });
      // PixiJS applies a cut to the latest instruction. Cut the fill before drawing the outlines.
      if (holePath) graphics.beginPath().path(holePath).cut();
    }
    if (line) strokePath(graphics, path, line, holePath);
  }

  finishPath();
};

/** Updates a shape without mutating React state or changing its original drawing position. */
const updateShapes = (shapes: ReadonlyMap<string, DrawShapeDefinition>, action: ShapeActionType) => {
  const next = new Map(shapes);
  if (action.type === ShapeAction.RemoveShape) {
    next.delete(action.id);
  } else if (action.definition) {
    next.set(action.id, action.definition);
  }
  return next;
};


/** Renders declarative shapes and styles as a single PixiJS graphics object. */
const PixiGraphics: React.FC<React.PropsWithChildren<PixiGraphicsProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiGraphicsProps>(props);
  const { properties } = propsContext;
  const [graphics] = useState(/** Creates one graphics object for this mounted scene element. */ () => new PIXI.Graphics());
  const { blendMode = BlendModes.Normal, tint = 0xffffff } = properties;
  const { update } = useContext(RenderingContext);

  const [state, dispatch] = useReducer(updateShapes, new Map<string, DrawShapeDefinition>());

  /** Registers geometry and style updates submitted by a descendant shape. */
  const drawShape = useCallback(
    (definition: DrawShapeDefinition) => dispatch({ type: ShapeAction.UpdateShape, id: definition.id, definition }),
    []
  );

  /** Removes the drawing entry owned by an unmounted shape. */
  const removeShape = useCallback((id: string) => dispatch({ type: ShapeAction.RemoveShape, id }), []);

  useGraphicsProps(graphics, {
    blendMode,
    tint
  });

  useEffect(/** Redraws changed shapes and requests a frame. */ () => {
    updateGraphics(graphics, state);
    update();
  }, [graphics, state, update]);

  return (
    <GraphicsContext.Provider value={{ drawShape, removeShape }}>
      <PropsContext.Provider value={propsContext}>
        <PixiDisplayObject item={graphics} {...properties}>
          {children}
        </PixiDisplayObject>
      </PropsContext.Provider>
    </GraphicsContext.Provider>
  );
};

export default PixiGraphics;
