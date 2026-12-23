import { Block } from 'framework7-react';
import { PixiCanvas, PixiSprite, PixiTilingSprite, RenderingContext, useAnimatedProgress } from '@mcastiello/pixi-reactive';
import React, { useContext, useEffect, useState } from 'react';
import CodeViewer from '../CodeViewer';
import { StyledCode } from '../PropsTable';
import { StyledIntroduction, StyledTitle } from '../StyledComponents';

const textures = {
  galaxy: './static/assets/galaxy.png',
  ship: './static/assets/spaceship.png'
};

/** Maps animation progress onto the ship’s horizontal position. */
export const Ship: React.FC = () => {
  const { width } = useContext(RenderingContext);
  const [position, updatePosition] = useState(0);
  const progress = useAnimatedProgress(10 * width, true);

  useEffect(/** Maps the latest animation progress to the ship’s position. */ () => {
    updatePosition((width + 300) * progress);
  }, [progress, width]);

  return <PixiSprite texture={'ship'} x={position - 150} alignY={0.5} />;
};

/** Moves a spaceship according to normalized animation progress. */
export const UseAnimatedProgressExample: React.FC = () => {
  return (
    <PixiCanvas textures={textures}>
      <PixiTilingSprite texture={'galaxy'} />
      <Ship />
    </PixiCanvas>
  );
};

/** Explains UseAnimatedProgress and presents a demo that moves a spaceship according to normalized animation progress. */
const UseAnimatedProgressDoc: React.FC = () => {
  return (
    <>
      <StyledTitle>useAnimatedProgress</StyledTitle>
      <StyledIntroduction>
        This hook will take as parameters a <StyledCode>duration</StyledCode> in milliseconds of the whole animation and an optional flag{' '}
        <StyledCode>loop</StyledCode> that will reset the animation each time it ends is set to <StyledCode>true</StyledCode>. <br />
        The return value will be a value between <StyledCode>0</StyledCode> and <StyledCode>1</StyledCode> representing the progress of the
        animation in percentage.
      </StyledIntroduction>
      <Block style={{ height: 300 }}>
        <UseAnimatedProgressExample />
      </Block>
      <Block>
        <CodeViewer src={'./static/examples/UseAnimatedProgressExample.tsx'} />
      </Block>
    </>
  );
};

export default UseAnimatedProgressDoc;
