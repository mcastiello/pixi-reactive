// @vitest-environment jsdom
import React, { act } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { importPixiWithCanvas, render, spyOnAssetLoad } from './render';
import type { Graphics } from 'pixi.js';
import type { RenderingContextType } from '../src/types';

const PIXI = await importPixiWithCanvas();
const lib = await import('../src');
const { defaultParentContext } = await import('../src/contexts');

let stage: InstanceType<typeof PIXI.Container>;
const updateScene = vi.fn();

beforeEach(/** Creates a fresh Pixi stage for each test. */ () => {
  stage = new PIXI.Container();
});


/** Wraps test children in the shared rendering, parent, and texture providers around the current fixture stage. */
function scene(children: React.ReactNode, textures: Record<string, InstanceType<typeof PIXI.Texture> | string[]> = {}, getTexture: RenderingContextType['getTexture'] = vi.fn()) {
  return (
    <lib.RenderingContext.Provider value={{ stage, getTexture, update: updateScene, renderId: 0, width: 320, height: 240 }}>
      <lib.ParentContext.Provider value={{ ...defaultParentContext, parent: stage, width: 320, height: 240 }}>
        <lib.TextureContext.Provider value={{ textures, resources: {} }}>
          {children}
        </lib.TextureContext.Provider>
      </lib.ParentContext.Provider>
    </lib.RenderingContext.Provider>
  );
}

/** Creates a texture with intrinsic dimensions for tests without loading an external image. */
function makeTexture(width = 40, height = 20) {
  return new PIXI.Texture({ source: new PIXI.TextureSource({ width, height }) });
}

describe('display objects', /** Groups tests for display objects. */ () => {
  it('preserves the unconfigured properties and listeners of a borrowed native object', /** Checks native ownership across mount and unmount. */ async () => {
    const item = new PIXI.Container({
      x: 50,
      alpha: 0.25,
      angle: 42,
      label: 'native',
      eventMode: 'dynamic',
      hitArea: new PIXI.Circle(0, 0, 8),
    });
    const nativeListener = vi.fn();
    const onAdded = vi.fn();
    const onRemoved = vi.fn();
    item.on('pointerdown', nativeListener);
    const view = render(scene(<lib.PixiDisplayObject item={item} onAdded={onAdded} onRemoved={onRemoved} />));

    expect(item).toMatchObject({ x: 50, alpha: 0.25, label: 'native', eventMode: 'dynamic' });
    expect(item.angle).toBeCloseTo(42);
    expect(item.hitArea).toBeInstanceOf(PIXI.Circle);
    expect(item.listeners('pointerdown')).toEqual([nativeListener]);
    expect(onAdded).toHaveBeenCalledExactlyOnceWith(stage);

    view.unmount();
    await act(/** Flushes any destruction queued during unmount. */ async () => {});
    expect(item.parent).toBeNull();
    expect(item.destroyed).toBe(false);
    expect(item.listeners('pointerdown')).toEqual([nativeListener]);
    expect(onRemoved).toHaveBeenCalledExactlyOnceWith(stage);
  });

  it('updates and detaches only the wrapper subscription when the callback also belongs to native code', /** Verifies independent listener subscriptions. */ () => {
    const item = new PIXI.Container();
    const shared = vi.fn();
    const replacement = vi.fn();
    const event = new PIXI.FederatedPointerEvent(new PIXI.EventBoundary(stage));
    item.on('pointerdown', shared);
    const view = render(scene(<lib.PixiDisplayObject item={item} onPointerDown={shared} />));

    item.emit('pointerdown', event);
    expect(shared).toHaveBeenCalledTimes(2);
    view.update(scene(<lib.PixiDisplayObject item={item} onPointerDown={replacement} />));
    item.emit('pointerdown', event);
    expect(shared).toHaveBeenCalledTimes(3);
    expect(replacement).toHaveBeenCalledExactlyOnceWith(event);
    view.update(scene(<lib.PixiDisplayObject item={item} />));
    expect(item.listeners('pointerdown')).toEqual([shared]);
    view.unmount();
    expect(item.listeners('pointerdown')).toEqual([shared]);
  });

  it('replaces an owned object and applies unchanged reactive props to the new borrowed object', /** Checks replacement and independent destruction settings. */ async () => {
    const owned = new PIXI.Container();
    const borrowed = new PIXI.Container({ x: 50, alpha: 0.25 });
    const onAdded = vi.fn();
    const onRemoved = vi.fn();
    /** Renders the selected object with an unchanged sibling to verify stacking order. */
    const contents = (item: InstanceType<typeof PIXI.Container>, destroyOnUnmount: boolean) => scene(
      <>
        <lib.PixiDisplayObject item={item} x={12} angle={42} destroyOnUnmount={destroyOnUnmount}
          onAdded={onAdded} onRemoved={onRemoved} />
        <lib.PixiContainer name="sibling" />
      </>,
    );
    const view = render(contents(owned, true));
    const sibling = stage.children[1];
    expect(owned.angle).toBeCloseTo(42);
    expect(owned.x).toBe(12);

    view.update(contents(borrowed, false));
    await act(/** Waits for disposal of the replaced instance. */ async () => {});
    expect(stage.children).toEqual([borrowed, sibling]);
    expect(owned.destroyed).toBe(true);
    expect(borrowed).toMatchObject({ x: 12, alpha: 0.25 });
    expect(borrowed.angle).toBeCloseTo(42);
    expect(onAdded).toHaveBeenCalledTimes(2);
    expect(onRemoved).toHaveBeenCalledOnce();

    view.unmount();
    await act(/** Confirms the borrowed instance survives detach. */ async () => {});
    expect(borrowed.destroyed).toBe(false);
    expect(onRemoved).toHaveBeenCalledTimes(2);
  });

  it('keeps already attached objects in their owner?s scene and allows destruction to be relinquished', /** Checks attachment and destruction independently. */ async () => {
    const item = new PIXI.Container();
    stage.addChild(item);
    const onAdded = vi.fn();
    const view = render(scene(<lib.PixiDisplayObject item={item} destroyOnUnmount onAdded={onAdded} />));
    expect(onAdded).not.toHaveBeenCalled();

    view.update(scene(<lib.PixiDisplayObject item={item} onAdded={onAdded} />));
    await act(/** Allows any queued disposal to run after relinquishing ownership. */ async () => {});
    expect(item.destroyed).toBe(false);

    view.unmount();
    await act(/** Confirms externally owned attachment survives the wrapper. */ async () => {});
    expect(item.parent).toBe(stage);
    expect(item.destroyed).toBe(false);
  });

  it('uses explicit angle or rotation on built-in components and destroys their mounted objects', /** Verifies compatibility for declarative wrappers. */ async () => {
    const view = render(scene(<lib.PixiSprite angle={90} />));
    const sprite = stage.children[0];
    expect(sprite.rotation).toBeCloseTo(Math.PI / 2);
    view.update(scene(<lib.PixiSprite angle={90} rotation={0.25} />));
    expect(sprite.rotation).toBeCloseTo(0.25);
    view.update(scene(<lib.PixiSprite angle={45} />));
    expect(sprite.rotation).toBeCloseTo(Math.PI / 4);

    view.unmount();
    await act(/** Flushes the built-in component's deferred disposal. */ async () => {});
    expect(sprite.destroyed).toBe(true);
  });

  it('updates sprites in-place and replaces interaction listeners', /** Checks that the implementation updates sprites in-place and replaces interaction listeners. */ () => {
    const texture = makeTexture();
    const firstClick = vi.fn();
    const secondClick = vi.fn();
    /** Renders the same named sprite with a new position or click handler so its identity can be checked. */
    const contents = (x: number, onClick: () => void) => (
      <lib.PixiContainer name="fleet">
        <lib.PixiSprite name="ship" texture={texture} x={x} y={7} anchorX={0.5}
          tint={0x99ccff} blendMode={lib.BlendModes.Add} interactive onClick={onClick} />
      </lib.PixiContainer>
    );
    const view = render(scene(contents(12, firstClick)));
    const fleet = stage.getChildByLabel('fleet') as InstanceType<typeof PIXI.Container>;
    const ship = fleet.getChildByLabel('ship') as InstanceType<typeof PIXI.Sprite>;
    expect(ship.texture).toBe(texture);
    expect(ship.position).toMatchObject({ x: 12, y: 7 });
    expect(ship.anchor.x).toBe(0.5);
    expect(ship.tint).toBe(0x99ccff);
    expect(ship.blendMode).toBe('add');
    act(/** Emits the initial sprite click and flushes the handler. */ () => {
      ship.emit('click', new PIXI.FederatedPointerEvent(new PIXI.EventBoundary(stage)));
    });

    view.update(scene(contents(31, secondClick)));
    expect(fleet.getChildByLabel('ship')).toBe(ship);
    expect(ship.x).toBe(31);
    act(/** Emits a second click after replacing the handler. */ () => {
      ship.emit('click', new PIXI.FederatedPointerEvent(new PIXI.EventBoundary(stage)));
    });
    expect(firstClick).toHaveBeenCalledOnce();
    expect(secondClick).toHaveBeenCalledOnce();
    view.unmount();
    expect(stage.children).toEqual([]);
  });

  it('sizes a tiling sprite to its canvas and wraps tile offsets', /** Checks that the implementation sizes a tiling sprite to its canvas and wraps tile offsets. */ () => {
    const texture = makeTexture();
    render(scene(<lib.PixiTilingSprite texture="tile" tileX={-45} tileY={26} tileScaleX={2} />, { tile: texture }));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.TilingSprite>;
    expect(sprite).toBeInstanceOf(PIXI.TilingSprite);
    expect(sprite.texture).toBe(texture);
    expect([sprite.width, sprite.height]).toEqual([320, 240]);
    expect(sprite.tilePosition).toMatchObject({ x: -5, y: 6 });
    expect(sprite.tileScale.x).toBe(2);
  });

  it('loads named frame sequences into an animated sprite', /** Checks that the implementation loads named frame sequences into an animated sprite. */ () => {
    const first = makeTexture();
    const second = makeTexture();
    render(scene(<lib.PixiAnimatedSprite frames="fly" />, { fly: ['fly1', 'fly2'], fly1: first, fly2: second }));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.AnimatedSprite>;
    expect(sprite).toBeInstanceOf(PIXI.AnimatedSprite);
    expect(sprite.textures).toEqual([first, second]);
    expect(sprite.currentFrame).toBe(0);
  });

  it('sets and clears a sprite mask with its React child', /** Checks that the implementation sets and clears a sprite mask with its React child. */ () => {
    const source = makeTexture();
    const mask = makeTexture();
    /** Renders the fixture sprite and selects whether its child mask is enabled. */
    const contents = (enabled: boolean) => (
      <lib.PixiSprite texture={source} name="masked">
        <lib.PixiMask texture={mask} enabled={enabled} />
      </lib.PixiSprite>
    );
    const view = render(scene(contents(true)));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.Sprite>;
    expect((sprite.mask as InstanceType<typeof PIXI.Sprite>).texture).toBe(mask);
    expect(sprite.children).toContain(sprite.mask);
    view.update(scene(contents(false)));
    expect(sprite.mask).toBeUndefined();
    expect(sprite.children).toHaveLength(0);
  });

  it('applies an asynchronously loaded texture to its parent sprite', /** Checks that the implementation applies an asynchronously loaded texture to its parent sprite. */ async () => {
    const texture = makeTexture();
    const fromURL = spyOnAssetLoad(PIXI.Assets).mockResolvedValue(texture);
    const onLoad = vi.fn();
    await act(/** Mounts the sprite and waits for the nested texture to resolve. */ async () => {
      render(scene(<lib.PixiSprite>
        <lib.PixiTexture src="/ship.png" name="ship" onLoad={onLoad} />
      </lib.PixiSprite>));
    });
    expect(fromURL).toHaveBeenCalledWith('/ship.png');
    expect(onLoad).toHaveBeenCalledOnce();
    expect((stage.children[0] as InstanceType<typeof PIXI.Sprite>).texture).toBe(texture);
    expect(texture.label).toBe('ship');
  });

  it('renders a scene to a texture using the requested size', /** Checks that the implementation renders a scene to a texture using the requested size. */ () => {
    const texture = PIXI.RenderTexture.create({ width: 60, height: 35 });
    /** Returns the fixture texture while recording the offscreen target and requested dimensions. */
    const getTexture = vi.fn<RenderingContextType['getTexture']>(() => texture);
    render(scene(
      <lib.PixiSprite>
        <lib.PixiRenderTexture width={60} height={35} name="rendered">
          <lib.PixiContainer name="content" />
        </lib.PixiRenderTexture>
      </lib.PixiSprite>,
      {},
      getTexture,
    ));
    const [target, width, height] = getTexture.mock.calls.at(-1)!;
    expect([width, height]).toEqual([60, 35]);
    expect(target).toBeInstanceOf(PIXI.Container);
    expect((target as InstanceType<typeof PIXI.Container>).getChildByLabel('content')).toBeInstanceOf(PIXI.Container);
    expect((stage.children[0] as InstanceType<typeof PIXI.Sprite>).texture).toBe(texture);
  });

  it('aligns HTML with its Pixi parent and applies the configured clipping', /** Checks that the implementation aligns HTML with its Pixi parent and applies the configured clipping. */ () => {
    const parent = new PIXI.Container();
    parent.label = 'overlay-parent';
    stage.addChild(parent);
    const view = render(
      <lib.ParentContext.Provider value={{
        ...defaultParentContext, parent, transform: [1, 0, 0, 1, 12, 9], left: -4, top: -3, width: 50, height: 30,
      }}>
        <lib.PixiHtmlContainer id="overlay" overflow={lib.Overflow.Horizontal}>
          <button type="button">Pause</button>
        </lib.PixiHtmlContainer>
      </lib.ParentContext.Provider>,
    );
    const overlay = view.host.querySelector<HTMLDivElement>('#overlay')!;
    expect(overlay.className).toBe('overlay-parent');
    expect(overlay.style.transform.replace(/\s/g, '')).toBe('matrix(1,0,0,1,12,9)');
    expect(overlay.style.overflowY).toBe('hidden');
    expect(overlay.querySelector('button')?.textContent).toBe('Pause');
  });

  it('updates the Pixi text object when its content changes', /** Checks that the implementation updates the Pixi text object when its content changes. */ () => {
    const view = render(scene(<lib.PixiText name="caption">First</lib.PixiText>));
    const text = stage.getChildByLabel('caption') as InstanceType<typeof PIXI.Text>;
    expect(text).toBeInstanceOf(PIXI.Text);
    expect(text.text).toBe('First');
    view.update(scene(<lib.PixiText name="caption">Second</lib.PixiText>));
    expect(stage.getChildByLabel('caption')).toBe(text);
    expect(text.text).toBe('Second');
  });
});

describe('graphics and shapes', /** Groups tests for graphics and shapes. */ () => {
  it('redraws with fill, line and hole definitions and clears removed shapes', /** Checks that the implementation redraws with fill, line and hole definitions and clears removed shapes. */ () => {
    const fill = vi.spyOn(PIXI.Graphics.prototype, 'fill');
    const line = vi.spyOn(PIXI.Graphics.prototype, 'stroke');
    const view = render(scene(
      <lib.PixiGraphics>
        <lib.Rectangle x={2} y={3} width={30} height={20}>
          <lib.FillStyle color={0xff0000} alpha={0.5} />
          <lib.LineStyle width={3} color={0x0000ff} />
          <lib.Holes>
            <lib.Circle x={12} y={10} radius={4} />
            <lib.Circle x={22} y={14} radius={3} />
          </lib.Holes>
        </lib.Rectangle>
      </lib.PixiGraphics>,
    ));
    const graphics = stage.children[0] as Graphics;
    expect(fill).toHaveBeenCalledWith({ color: 0xff0000, alpha: 0.5 });
    expect(line).toHaveBeenCalledWith(expect.objectContaining({ width: 3, color: 0x0000ff, alpha: 1, alignment: 0.5 }));
    expect(graphics.containsPoint(new PIXI.Point(4, 5))).toBe(true);
    expect(graphics.containsPoint(new PIXI.Point(12, 10))).toBe(false);
    expect(graphics.containsPoint(new PIXI.Point(22, 14))).toBe(false);
    view.update(scene(<lib.PixiGraphics />));
    expect(graphics.containsPoint(new PIXI.Point(4, 5))).toBe(false);
  });

  it('applies a transformed shape texture', /** Checks that the implementation applies a transformed shape texture. */ () => {
    const fill = vi.spyOn(PIXI.Graphics.prototype, 'fill');
    const texture = makeTexture();
    render(scene(
      <lib.PixiGraphics>
        <lib.Rectangle x={0} y={0} width={30} height={20}>
          <lib.FillStyle>
            <lib.ShapeTexture texture={texture} x={4} y={5} />
          </lib.FillStyle>
        </lib.Rectangle>
      </lib.PixiGraphics>,
    ));
    expect(fill).toHaveBeenCalledWith(expect.objectContaining({ texture, matrix: expect.any(PIXI.Matrix), textureSpace: 'global' }));
  });

  const shapes = [
    ['circle', <lib.Circle x={0} y={0} radius={10} />, 'circle', [0, 0, 10]],
    ['ellipse', <lib.Ellipse x={0} y={0} width={10} height={8} />, 'ellipse', [0, 0, 10, 8]],
    ['rounded rectangle', <lib.Rectangle x={0} y={0} width={10} height={8} borderRadius={2} />, 'roundRect', [0, 0, 10, 8, 2]],
    ['polygon', <lib.Polygon><lib.Point x={0} y={0} /><lib.Point x={10} y={0} /><lib.Point x={0} y={10} /></lib.Polygon>, 'poly', [expect.arrayContaining([expect.any(PIXI.Point)])]],
    ['star', <lib.Star x={0} y={0} radius={10} innerRadius={5} />, 'star', [0, 0, 5, 10, 5, 0]],
    ['path', <lib.Path><lib.Point x={1} y={2} /><lib.Point x={5} y={6} /></lib.Path>, 'lineTo', [5, 6]],
    ['arc', <lib.Arc x={2} y={3} radius={4} startAngle={0} endAngle={Math.PI} />, 'arc', [2, 3, 4, 0, Math.PI, false]],
    ['arc curve', <lib.ArcCurve controlX={1} controlY={2} xTo={3} yTo={4} radius={5} />, 'arcTo', [1, 2, 3, 4, 5]],
    ['quadratic curve', <lib.QuadraticCurve controlX={1} controlY={2} xTo={3} yTo={4} />, 'quadraticCurveTo', [1, 2, 3, 4]],
    ['Bézier curve', <lib.BezierCurve controlX={1} controlY={2} controlX2={3} controlY2={4} xTo={5} yTo={6} />, 'bezierCurveTo', [1, 2, 3, 4, 5, 6]],
  ] as const;

  it.each(shapes)('draws a %s with the corresponding Pixi operation', /** Checks that each shape forwards drawing to the expected Pixi operation. */ (_shape, element, operation, args) => {
    const draw = vi.spyOn(PIXI.GraphicsPath.prototype, operation);
    render(scene(<lib.PixiGraphics>{element}</lib.PixiGraphics>));
    expect(draw).toHaveBeenCalledWith(...args);
  });

  it('draws a curve and matching path as one stroke using the first segment style', /** Checks that the implementation draws a curve and matching path as one stroke using the first segment style. */ () => {
    render(scene(
      <lib.PixiGraphics>
        <lib.BezierCurve xFrom={20} yFrom={20} xTo={130} yTo={60} controlX={60} controlY={110} controlX2={130} controlY2={60}>
          <lib.LineStyle color={0xff0000} width={5} native />
        </lib.BezierCurve>
        <lib.Path>
          <lib.Point x={130} y={60} />
          <lib.Point x={200} y={170} />
        </lib.Path>
      </lib.PixiGraphics>,
    ));
    const graphics = stage.children[0] as Graphics;
    const instructions = graphics.context.instructions.filter(/** Selects stroke operations from the graphics instruction buffer. */ (instruction) => instruction.action === 'stroke');
    expect(instructions).toHaveLength(1);
    const stroke = instructions[0].data;
    expect(stroke.style).toMatchObject({ color: 0xff0000, width: 5, pixelLine: true });
    expect(stroke.path.getLastPoint(new PIXI.Point())).toMatchObject({ x: 200, y: 170 });
    expect(stroke.path.shapePath.shapePrimitives).toHaveLength(1);
  });
});

describe('filters', /** Groups tests for filters. */ () => {
  it('attaches the expected Pixi filters with configured properties and removes them on unmount', /** Checks that the implementation attaches the expected Pixi filters with configured properties and removes them on unmount. */ () => {
    const view = render(scene(
      <lib.PixiContainer name="filtered">
        <lib.AlphaFilter alpha={0.4} padding={2} />
        <lib.BlurFilter blurX={3} blurY={5} quality={2} />
        <lib.FXAAFilter enabled={false} />
        <lib.NoiseFilter noise={0.25} seed={0.5} />
      </lib.PixiContainer>,
    ));
    const parent = stage.getChildByLabel('filtered') as InstanceType<typeof PIXI.Container>;
    const [alpha, blur, fxaa, noise] = parent.filters!;
    expect(alpha).toBeInstanceOf(PIXI.AlphaFilter);
    expect(alpha).toMatchObject({ alpha: expect.closeTo(0.4), padding: 2 });
    expect(blur).toBeInstanceOf(PIXI.BlurFilter);
    expect(blur).toMatchObject({ strengthX: 3, strengthY: 5, quality: 2 });
    expect(fxaa).toBeInstanceOf(PIXI.Filter);
    expect(fxaa.enabled).toBe(false);
    expect(noise).toBeInstanceOf(PIXI.NoiseFilter);
    expect(noise).toMatchObject({ noise: 0.25, seed: 0.5 });
    view.update(scene(<lib.PixiContainer name="filtered" />));
    expect(parent.filters).toEqual([]);
  });

  const effects = [
    [<lib.BlackAndWhiteEffect />, 'blackAndWhite', [true]],
    [<lib.BrightnessEffect amount={0.2} />, 'brightness', [0.2, true]],
    [<lib.BrowniEffect />, 'browni', [true]],
    [<lib.ColorToneEffect desaturation={0.1} toned={0.4} lightColor={0xeeeeee} darkColor={0x333333} />,
      'colorTone', [0.1, 0.4, 0xeeeeee, 0x333333, true]],
    [<lib.ContrastEffect amount={0.2} />, 'contrast', [0.2, true]],
    [<lib.DesaturateEffect />, 'desaturate', []],
    [<lib.GreyScaleEffect amount={0.2} />, 'greyscale', [0.2, true]],
    [<lib.HueEffect rotation={65} />, 'hue', [65, true]],
    [<lib.KodachromeEffect />, 'kodachrome', [true]],
    [<lib.LsdEffect />, 'lsd', [true]],
    [<lib.NegativeEffect />, 'negative', [true]],
    [<lib.NightEffect amount={0.2} />, 'night', [0.2, true]],
    [<lib.PolaroidEffect />, 'polaroid', [true]],
    [<lib.PredatorEffect amount={0.2} />, 'predator', [0.2, true]],
    [<lib.SaturateEffect amount={0.2} />, 'saturate', [0.2, true]],
    [<lib.SepiaEffect />, 'sepia', [true]],
    [<lib.TechnicolorEffect />, 'technicolor', [true]],
    [<lib.ToBGREffect />, 'toBGR', [true]],
    [<lib.VintageEffect />, 'vintage', [true]],
  ] as const;

  it.each(effects)('composes the %s effect using %s', /** Checks the Pixi method and arguments registered by each color effect. */ (effect, method, args) => {
    const applyEffect = vi.spyOn(PIXI.ColorMatrixFilter.prototype, method);
    render(scene(<lib.ColorMatrixFilter>{effect}</lib.ColorMatrixFilter>));
    expect(applyEffect).toHaveBeenCalledWith(...args);
  });

  it('updates color matrix effects as they are disabled and removed', /** Checks that the implementation updates color matrix effects as they are disabled and removed. */ () => {
    /** Renders the chosen color effect sequence under the same enclosing filter. */
    const contents = (effects?: React.ReactNode) => scene(<lib.ColorMatrixFilter>{effects}</lib.ColorMatrixFilter>);
    const initial = Array.from(new PIXI.ColorMatrixFilter().matrix);
    const view = render(contents(<lib.BrightnessEffect amount={0.2} />));
    const filter = stage.filters![0] as InstanceType<typeof PIXI.ColorMatrixFilter>;
    expect(Array.from(filter.matrix)).not.toEqual(initial);
    view.update(contents(<lib.BrightnessEffect amount={0.8} enabled={false} />));
    expect(Array.from(filter.matrix)).toEqual(initial);
    view.update(contents(<lib.NegativeEffect multiply={false} />));
    expect(Array.from(filter.matrix)).not.toEqual(initial);
    view.update(contents());
    expect(Array.from(filter.matrix)).toEqual(initial);
  });
});

describe('scene updates and optional configuration', /** Groups tests for scene updates and optional configuration. */ () => {
  it('aligns a textured sprite relative to its canvas with explicit dimensions', /** Checks that the implementation aligns a textured sprite relative to its canvas with explicit dimensions. */ () => {
    const texture = makeTexture();
    render(scene(
      <lib.PixiSprite texture={texture} width={30} height={15} alignX={0.25} alignY={0.75} x={5} y={-3} />,
    ));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.Sprite>;
    expect(sprite.position).toMatchObject({ x: 85, y: 177 });
    expect(sprite.anchor).toMatchObject({ x: 0.25, y: 0.75 });
    expect([sprite.width, sprite.height]).toEqual([30, 15]);
  });

  it('configures and clears interaction and filter rectangles', /** Checks that the implementation configures and clears interaction and filter rectangles. */ () => {
    const area = { x: 5, y: 10, width: 20, height: 30 };
    const view = render(scene(<lib.PixiContainer name="scene" hitArea={area} filterArea={area} cursor={lib.CursorType.Pointer} />));
    const container = stage.children[0] as InstanceType<typeof PIXI.Container>;
    expect(container.cursor).toBe('pointer');
    expect(container.hitArea).toMatchObject(area);
    expect(container.filterArea).toMatchObject(area);
    view.update(scene(<lib.PixiContainer name="scene" />));
    expect(container.hitArea).toBeNull();
    expect(container.filterArea).toBeUndefined();
  });

  it('notifies display object callbacks when the frame advances and is rendered', /** Checks that the implementation notifies display object callbacks when the frame advances and is rendered. */ () => {
    const onUpdate = vi.fn();
    const onAfterRender = vi.fn();
    /** Supplies controlled animation and renderer identifiers for the display-object callback fixture. */
    const content = (frameId: number, renderId: number) => (
      <lib.AnimationContext.Provider value={{
        frameId, elapsed: 16, history: [], fps: 60, averageFps: 60, minFps: 60, maxFps: 60,
      }}>
        <lib.RenderingContext.Provider value={{
          stage,
          renderId,
          width: 320,
          height: 240,
          /** Records an invalidation as a no-op in the frame-notification fixture. */
          update: () => {},
          /** Supplies an empty texture result in the frame-notification fixture. */
          getTexture: () => undefined,
        }}>
          <lib.ParentContext.Provider value={{ ...defaultParentContext, parent: stage }}>
            <lib.PixiContainer onUpdate={onUpdate} onAfterRender={onAfterRender} />
          </lib.ParentContext.Provider>
        </lib.RenderingContext.Provider>
      </lib.AnimationContext.Provider>
    );
    const view = render(content(0, 0));
    onUpdate.mockClear();
    onAfterRender.mockClear();
    view.update(content(1, 0));
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onAfterRender).not.toHaveBeenCalled();
    view.update(content(1, 1));
    expect(onUpdate).toHaveBeenCalledOnce();
    expect(onAfterRender).toHaveBeenCalledOnce();
  });

  it('notifies completion when the only frame in a sequence plays', /** Checks that the implementation notifies completion when the only frame in a sequence plays. */ () => {
    const texture = makeTexture();
    const textures = { frames: ['still'], still: texture };
    const onAnimationComplete = vi.fn();
    /** Creates the single-frame scene with the requested playback state. */
    const spriteScene = (playing: boolean) => scene(
      <lib.PixiAnimatedSprite frames="frames" playing={playing} onAnimationComplete={onAnimationComplete} />,
      textures,
    );
    const view = render(spriteScene(false));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.AnimatedSprite>;
    expect(sprite.textures).toEqual([texture]);
    expect(onAnimationComplete).not.toHaveBeenCalled();
    view.update(spriteScene(true));
    expect(sprite.currentFrame).toBe(0);
    expect(onAnimationComplete).toHaveBeenCalledOnce();
  });
  it('advances through loaded frames and pauses at the initial frame', /** Checks that the implementation advances through loaded frames and pauses at the initial frame. */ () => {
    const first = makeTexture();
    const last = makeTexture();
    const textures = { frames: ['first', 'last'], first, last };
    const onAnimationComplete = vi.fn();
    /** Provides explicit elapsed time and playback state for the multi-frame sprite fixture. */
    const contents = (frameId: number, elapsed: number, playing: boolean) => (
      <lib.AnimationContext.Provider value={{
        frameId, elapsed, history: [], fps: 20, averageFps: 20, minFps: 20, maxFps: 20,
      }}>
        {scene(<lib.PixiAnimatedSprite frames="frames" playing={playing} fps={20}
          onAnimationComplete={onAnimationComplete} />, textures)}
      </lib.AnimationContext.Provider>
    );
    const view = render(contents(0, 0, true));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.AnimatedSprite>;
    expect(sprite.texture).toBe(first);
    expect([sprite.width, sprite.height]).toEqual([40, 20]);
    view.update(contents(1, 50, true));
    expect(sprite.currentFrame).toBe(1);
    expect(sprite.texture).toBe(last);
    expect(onAnimationComplete).toHaveBeenCalledOnce();
    view.update(contents(1, 50, false));
    expect(sprite.texture).toBe(first);
  });

  it('clamps a requested initial animation frame to the loaded sequence', /** Checks that the implementation clamps a requested initial animation frame to the loaded sequence. */ () => {
    const first = makeTexture();
    const last = makeTexture();
    const view = render(scene(<lib.PixiAnimatedSprite frames={['first', 'last']} currentFrame={9} />, { first, last }));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.AnimatedSprite>;
    expect(sprite.currentFrame).toBe(1);
    view.update(scene(<lib.PixiAnimatedSprite frames={['first', 'last']} currentFrame={-1} />, { first, last }));
    expect(sprite.currentFrame).toBe(0);
  });

  it('uses the dimensions of an explicitly sized tiling sprite', /** Checks that the implementation uses the dimensions of an explicitly sized tiling sprite. */ () => {
    render(scene(<lib.PixiTilingSprite texture={makeTexture()} width={120} height={64} />));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.TilingSprite>;
    expect([sprite.width, sprite.height]).toEqual([120, 64]);
  });

  it('uses text as a sprite texture when nested in a sprite', /** Checks that the implementation uses text as a sprite texture when nested in a sprite. */ () => {
    const texture = PIXI.RenderTexture.create({ width: 100, height: 20 });
    /** Returns a known texture when the fixture rasterizes a text object. */
    const getTexture = vi.fn(() => texture);
    render(scene(<lib.PixiSprite><lib.PixiText>Texture label</lib.PixiText></lib.PixiSprite>, {}, getTexture));
    const sprite = stage.children[0] as InstanceType<typeof PIXI.Sprite>;
    expect(sprite.texture).toBe(texture);
    expect(getTexture).toHaveBeenCalledWith(expect.any(PIXI.Text), expect.any(Number), expect.any(Number));
    expect(sprite.children).toHaveLength(0);
  });

  const strokes = [
    [lib.LineCap.Butt, lib.LineJoin.Miter],
    [lib.LineCap.Round, lib.LineJoin.Round],
    [lib.LineCap.Square, lib.LineJoin.Bevel],
  ] as const;

  it.each(strokes)('draws textured strokes with %s ends and %s joins', /** Checks the cap and join styles sent to Pixi for each textured stroke. */ (cap, join) => {
    const texture = makeTexture();
    const stroke = vi.spyOn(PIXI.Graphics.prototype, 'stroke');
    render(scene(
      <lib.PixiGraphics>
        <lib.Rectangle x={0} y={0} width={80} height={40}>
          <lib.LineStyle width={5} cap={cap} join={join}>
            <lib.ShapeTexture texture={texture} />
          </lib.LineStyle>
        </lib.Rectangle>
      </lib.PixiGraphics>,
    ));
    expect(stroke).toHaveBeenCalledWith(expect.objectContaining({
      width: 5, cap, join, texture, textureSpace: 'global',
    }));
  });

  it('moves a hole in a filled area and restores the fill when the holes component unmounts', /** Checks that the implementation moves a hole in a filled area and restores the fill when the holes component unmounts. */ () => {
    /** Renders a filled rectangle with a hole at the requested position, or removes the hole when given undefined. */
    const shape = (holeX?: number) => scene(
      <lib.PixiGraphics>
        <lib.Rectangle x={0} y={0} width={50} height={50}>
          <lib.FillStyle />
          {holeX !== undefined && <lib.Holes><lib.Circle x={holeX} y={25} radius={6} /></lib.Holes>}
        </lib.Rectangle>
      </lib.PixiGraphics>,
    );
    const view = render(shape(25));
    const graphics = stage.children[0] as Graphics;
    const center = new PIXI.Point(25, 25);
    expect(graphics.containsPoint(center)).toBe(false);
    view.update(shape(38));
    expect(graphics.containsPoint(center)).toBe(true);
    expect(graphics.containsPoint(new PIXI.Point(38, 25))).toBe(false);
    view.update(shape());
    expect(graphics.containsPoint(new PIXI.Point(38, 25))).toBe(true);
  });

  it('applies vertical clipping to HTML over a Pixi object', /** Checks that the implementation applies vertical clipping to HTML over a Pixi object. */ () => {
    const parent = new PIXI.Container();
    stage.addChild(parent);
    const view = render(
      <lib.ParentContext.Provider value={{
        ...defaultParentContext, parent, transform: [1, 0, 0, 1, 0, 0], width: 50, height: 30,
      }}>
        <lib.PixiHtmlContainer id="overlay" overflow={lib.Overflow.Vertical}>Overlay</lib.PixiHtmlContainer>
      </lib.ParentContext.Provider>,
    );
    expect(view.host.querySelector<HTMLDivElement>('#overlay')?.style.overflowX).toBe('hidden');
  });

  it('previews standalone components safely without optional providers', /** Checks that the implementation previews standalone components safely without optional providers. */ async () => {
    spyOnAssetLoad(PIXI.Assets).mockResolvedValue(makeTexture());
    const view = render(
      <>
        <lib.PixiContainer name="standalone">
          <lib.PixiRenderTexture width={20} height={10} />
          <lib.PixiSprite texture={makeTexture()} width={20} height={10} detectImpacts />
        </lib.PixiContainer>
        <lib.BrightnessEffect />
        <lib.LineStyle />
        <lib.FillStyle />
        <lib.Holes />
        <lib.Point x={1} y={2} />
        <lib.Circle x={0} y={0} radius={3} />
        <lib.ShapeTexture src="/texture.png" />
        <lib.PixiTexture src="/texture.png" />
      </>,
    );
    await act(/** Flushes the standalone texture requests and context effects. */ async () => {});
    expect(defaultParentContext.parent.getChildByLabel('standalone')).toBeInstanceOf(PIXI.Container);
    view.unmount();
    expect(defaultParentContext.parent.getChildByLabel('standalone')).toBeNull();
  });
});
