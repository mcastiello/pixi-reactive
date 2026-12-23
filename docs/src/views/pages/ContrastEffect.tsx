import { Block, Toggle } from 'framework7-react';
import { PixiCanvas, PixiSprite, PixiTilingSprite, ColorMatrixFilter, ContrastEffect } from '@mcastiello/pixi-reactive';
import React, { useCallback, useReducer, useState } from 'react';
import { amountEffectProps } from './Effects';
import CodeViewer from '../CodeViewer';
import PropsTable, { PropsDefinition } from '../PropsTable';
import { StyledIntroduction, StyledSectionTitle, StyledTitle } from '../StyledComponents';

const props: PropsDefinition = [...amountEffectProps];

const textures = {
  galaxy: './static/assets/galaxy.png',
  ship: './static/assets/spaceship.png'
};

/** Changes contrast on a moving spaceship. */
export const ContrastEffectExample: React.FC<{ enabled: boolean }> = ({ enabled }) => {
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
        <ContrastEffect amount={0.75} />
      </ColorMatrixFilter>
    </PixiCanvas>
  );
};

/** Explains ContrastEffect and presents a demo that changes contrast on a moving spaceship. */
const ContrastEffectDoc: React.FC = () => {
  const [enabled, setEnabled] = useState(true);
  /** Toggles the active effect so the canvas can be compared with the unmodified scene. */
  const toggle = useCallback(() => setEnabled(!enabled), [enabled]);

  return (
    <>
      <StyledTitle>ContrastEffect</StyledTitle>
      <StyledIntroduction>This effect the level of contrast in the scene.</StyledIntroduction>
      <Block style={{ textAlign: 'right' }}>
        <span style={{ marginRight: 10 }}>{'Toggle Filter'}</span>
        <Toggle defaultChecked onChange={toggle} />
      </Block>
      <Block style={{ height: 300 }}>
        <ContrastEffectExample enabled={enabled} />
      </Block>
      <Block>
        <CodeViewer src={'./static/examples/ContrastEffectExample.tsx'} />
      </Block>
      <StyledSectionTitle>Properties</StyledSectionTitle>
      <PropsTable props={props} />
    </>
  );
};

export default ContrastEffectDoc;
