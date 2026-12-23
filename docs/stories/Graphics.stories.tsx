import type { Meta, StoryObj } from '@storybook/react-vite';
import { ArcExample } from '../src/views/pages/Arc';
import { ArcCurveExample } from '../src/views/pages/ArcCurve';
import { BezierCurveExample } from '../src/views/pages/BezierCurve';
import { CircleExample } from '../src/views/pages/Circle';
import { EllipseExample } from '../src/views/pages/Ellipse';
import { FillStyleExample } from '../src/views/pages/FillStyle';
import { HolesExample } from '../src/views/pages/Holes';
import { LineStyleExample } from '../src/views/pages/LineStyle';
import { PathExample, DrawPathExample } from '../src/views/pages/Path';
import { PolygonExample } from '../src/views/pages/Polygon';
import { QuadraticCurveExample } from '../src/views/pages/QuadraticCurve';
import { RectangleExample } from '../src/views/pages/Rectangle';
import { PixiShapeTextureExample } from '../src/views/pages/ShapeTexture';
import { StarExample } from '../src/views/pages/Star';

const meta = { title: 'Graphics' } satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

export const Arc: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws part of a circle on the canvas. */
  render: () => <ArcExample />,
};

export const ArcCurve: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that draws an arc as a segment of a path. */
  render: () => <ArcCurveExample />,
};

export const BezierCurve: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws a curve with two control points. */
  render: () => <BezierCurveExample />,
};

export const Circle: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws a circle with an explicit stroke. */
  render: () => <CircleExample />,
};

export const Ellipse: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws an oval from horizontal and vertical radii. */
  render: () => <EllipseExample />,
};

export const FillStyle: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that fills a shape with a configured color. */
  render: () => <FillStyleExample />,
};

export const Holes: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that cuts circular holes from a filled rectangle. */
  render: () => <HolesExample />,
};

export const LineStyle: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that demonstrates the stroke options on a star. */
  render: () => <LineStyleExample />,
};

export const Path: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that draws a connected path with mixed segment types. */
  render: () => <PathExample />,
};

export const DrawPath: Story = {
  /** Reuses the documentation example that turns pointer gestures into editable paths. */
  render: () => <DrawPathExample />,
};

export const Polygon: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that creates a polygon from a sequence of points. */
  render: () => <PolygonExample />,
};

export const QuadraticCurve: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws a curve with one control point. */
  render: () => <QuadraticCurveExample />,
};

export const Rectangle: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws a configured rectangle. */
  render: () => <RectangleExample />,
};

export const PixiShapeTexture: Story = {
  parameters: { canvasHeight: 200 },
  /** Reuses the documentation example that fills shapes with image textures. */
  render: () => <PixiShapeTextureExample />,
};

export const Star: Story = {
  parameters: { canvasHeight: 250 },
  /** Reuses the documentation example that draws a star with a configured number of points. */
  render: () => <StarExample />,
};
