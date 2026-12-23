import * as PIXI from 'pixi.js';

export type ShapeTextureType = {
  texture?: PIXI.Texture;
  matrix?: PIXI.Matrix;
  /** Publishes the texture used by the enclosing fill or stroke. Pass undefined to clear it. */
  setTexture: (texture?: PIXI.Texture) => void;
  /** Updates the transform used to sample a fill or stroke texture. */
  setMatrix: (matrix?: PIXI.Matrix) => void;
};

export type FillDefinition = FillStyleType & TextureStyleType;
export type LineDefinition = LineStyleType & TextureStyleType;

export type ShapeStyleType = {
  fill?: FillDefinition;
  line?: LineDefinition;
  holes?: ShapeType[];
  /** Sets the current shape's fill or clears it when given undefined. */
  setFillStyle: (fill?: FillDefinition) => void;
  /** Sets the current shape's stroke or clears it when given undefined. */
  setLineStyle: (line?: LineDefinition) => void;
  /** Replaces the cutout shapes that apply to the current shape. */
  setHoles: (holes?: ShapeType[]) => void;
};

export enum LineJoin {
  Miter = 'miter',
  Round = 'round',
  Bevel = 'bevel'
}

export enum LineCap {
  Butt = 'butt',
  Round = 'round',
  Square = 'square'
}

export enum ShapeAction {
  UpdateShape,
  RemoveShape
}

export type GraphicsState = {
  shapes: string[];
  shapeMap: Map<string, DrawShapeDefinition>;
};

export type ShapeActionType = {
  type: ShapeAction;
  id: string;
  definition?: DrawShapeDefinition;
};

export enum Shapes {
  Path,
  Circle,
  Ellipse,
  Polygon,
  Rect,
  RoundedRect,
  Star,
  Arc,
  ArcCurve,
  BezierCurve,
  QuadraticCurve
}

export type ShapeGenericType = {
  name?: string;
};

export type ShapeType = ShapeGenericType & {
  type: Shapes;
  params: number[];
  points?: PIXI.Point[];
};

type TextureStyleType = {
  texture?: PIXI.Texture;
  matrix?: PIXI.Matrix;
};

export type FillStyleType = {
  alpha?: number;
  color?: number;
};

export type LineStyleType = FillStyleType & {
  alignment?: number;
  cap?: LineCap;
  join?: LineJoin;
  miterLimit?: number;
  native?: boolean;
  width?: number;
};

export type DrawShapeDefinition = ShapeType & {
  id: string;
  fill?: FillDefinition;
  line?: LineDefinition;
  holes?: ShapeType[];
};

export type GraphicsContextType = {
  /** Registers a shape for drawing or updates the definition already registered under its identifier. */
  drawShape: (definition: DrawShapeDefinition) => void;
  /** Removes the shape associated with the given identifier. */
  removeShape: (id: string) => void;
};

export type Coords = {
  x: number;
  y: number;
};

export type Area = Coords & {
  width: number;
  height: number;
};

export type RectangleType = ShapeGenericType &
  Area & {
    borderRadius?: number;
  };

export type CircleType = ShapeGenericType &
  Coords & {
    radius: number;
  };

export type QuadraticCurveType = ShapeGenericType & {
  xFrom?: number;
  yFrom?: number;
  xTo: number;
  yTo: number;
  controlX: number;
  controlY: number;
};

export type ArcCurveType = QuadraticCurveType & {
  radius: number
};

export type BezierCurveType = QuadraticCurveType & {
  controlX2: number;
  controlY2: number;
};

export type ArcType = ShapeGenericType &
  CircleType &
  Coords & {
    startAngle: number;
    endAngle: number;
    anticlockwise?: boolean;
  };

export type EllipseType = ShapeGenericType & Area;

export type RegularPolygonType = CircleType & {
  sides?: number;
  rotation?: number;
};

export type StarType = CircleType & {
  points?: number;
  innerRadius?: number;
  rotation?: number;
};

export type PointProps = Coords & {
  id?: string;
};

export type PointsContextType = {
  points: PIXI.Point[];
  /** Registers or updates a point by identifier while retaining its position in the sequence. */
  addPoint: (id: string, point: Coords) => void;
  /** Removes a point from the active point sequence. */
  removePoint: (id: string) => void;
};

export type PointsState = {
  points: string[];
  pointMap: Map<string, Coords>;
};

export enum PointAction {
  Add,
  Remove
}

export type PointActionType = {
  type: PointAction;
  id: string;
  point?: Coords;
};
