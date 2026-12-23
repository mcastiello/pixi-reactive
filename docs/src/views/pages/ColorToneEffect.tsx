import { Block, Toggle } from 'framework7-react';
import { PixiCanvas, PixiSprite, PixiTilingSprite, ColorMatrixFilter, ColorToneEffect } from '@mcastiello/pixi-reactive';
import React, { useCallback, useReducer, useState } from 'react';
import { effectProps } from './Effects';
import CodeViewer from '../CodeViewer';
import PropsTable, { PropsDefinition } from '../PropsTable';
import { StyledIntroduction, StyledSectionTitle, StyledTitle } from '../StyledComponents';

const props: PropsDefinition = [
  ['desaturation', true, 'number', 'null', 'Desaturation amount'],
  ['toned', true, 'number', 'null', 'Toned amount'],
  ['lightColor', true, 'number', 'null', 'Tone value for light colors'],
  ['darkColor', true, 'number', 'null', 'Tone value for dark colors'],
  ...effectProps
];

const textures = {
  galaxy: './static/assets/galaxy.png',
  ship: './static/assets/spaceship.png'
};

/** Remaps the highlights and shadows of a moving spaceship. */
export const ColorToneEffectExample: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [trackSize, setTrackSize] = useState(0);
  /** Scales the travel distance with the canvas width and leaves room for the sprite to enter and exit. */
  const resize = useCallback((size: { width: number }) => setTrackSize(size.width + 300), []);
  /** Advances the spaceship by one step and wraps at the end of its travel track. */
  const reducer = useCallback((position: number) => (position + 1) % trackSize, [trackSize]);
  const [position, update] = useReducer(reducer, 0);

  return (
    <PixiCanvas textures={textures} onUpdate={update} onResize={resize}>
      <PixiTilingSprite texture={'galaxy'} />
      <PixiSprite texture={'ship'} x={position - 150} alignY={0.5} />
      <ColorMatrixFilter enabled={enabled}>
        <ColorToneEffect desaturation={0.5} toned={0.5} lightColor={0x44e580} darkColor={0x00ff34} />
      </ColorMatrixFilter>
    </PixiCanvas>
  );
};

/** Explains ColorToneEffect and presents a demo that remaps the highlights and shadows of a moving spaceship. */
const ColorToneEffectDoc: React.FC = () => {
  const [enabled, setEnabled] = useState(true);
  /** Toggles the active effect so the canvas can be compared with the unmodified scene. */
  const toggle = useCallback(() => setEnabled(!enabled), [enabled]);

  return (
    <>
      <StyledTitle>ColorToneEffect</StyledTitle>
      <StyledIntroduction>
        This effect is a bit of a mystery, the official description says: We don't know exactly what it does, kind of gradient map, but
        funny to play with!.
      </StyledIntroduction>
      <Block style={{ textAlign: 'right' }}>
        <span style={{ marginRight: 10 }}>{'Toggle Filter'}</span>
        <Toggle defaultChecked onChange={toggle} />
      </Block>
      <Block style={{ height: 300 }}>
        <ColorToneEffectExample enabled={enabled} />
      </Block>
      <Block>
        <CodeViewer src={'./static/examples/ColorToneEffectExample.tsx'} />
      </Block>
      <StyledSectionTitle>Properties</StyledSectionTitle>
      <PropsTable props={props} />
    </>
  );
};

export default ColorToneEffectDoc;
