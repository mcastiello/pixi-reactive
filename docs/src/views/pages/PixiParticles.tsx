import { Block } from 'framework7-react';
import React, { useReducer } from 'react';
import { PixiCanvas, PixiTilingSprite, PixiSprite } from '@mcastiello/pixi-reactive';
import { PixiParticles } from '@mcastiello/pixi-reactive-particles';
import CodeViewer from '../CodeViewer';
import PropsTable, { PropsDefinition, StyledCode } from '../PropsTable';
import { StyledTitle, StyledIntroduction, StyledSectionTitle, StyledLink } from '../StyledComponents';
import ThrusterConfig from '../thruster.json';
import { genericProps } from './PixiContainer';

const props: PropsDefinition = [
  ['textures', false, 'string', 'null', 'List of texture names separated by a space'],
  ['config', true, 'ParticleEmitterConfig', 'null', 'Object containing the particle emitter configuration'],
  ['emit', false, 'boolean', 'true', 'Whether or not the emitter should generate particles'],
  ...genericProps
];

const textures = {
  galaxy: './static/assets/galaxy.png',
  stars: './static/assets/slow-stars.png',
  sheet: './static/assets/spritesheet.json'
};

/** Renders a spaceship thruster using the example emitter configuration. */
export const PixiParticlesExample: React.FC = () => {
  const [galaxyPosition, updateGalaxyPosition] = useReducer(/** Scrolls the galaxy texture behind the thruster. */ (position) => position - 1, 0);

  return (
    <PixiCanvas height={300} textures={textures} onUpdate={updateGalaxyPosition}>
      <PixiTilingSprite texture={'galaxy'} tileX={galaxyPosition} />
      <PixiSprite texture={'spaceship'} x={100} alignY={0.5}>
        <PixiParticles textures={'particle fire'} config={ThrusterConfig} />
      </PixiSprite>
    </PixiCanvas>
  );
};

/** Documents native particle rendering and shows the legacy emitter JSON used by the thruster. */
const PixiParticlesDoc: React.FC = () => {
  return (
    <>
      <StyledTitle>PixiParticles</StyledTitle>
      <StyledIntroduction>
        <StyledCode>PixiParticles</StyledCode> renders particles using the PixiJS{' '}
        <StyledLink href={'https://pixijs.com/8.x/guides/components/scene-objects/particle-container'} text={'ParticleContainer'} external target={'_blank'} />.
        It accepts the legacy emitter configuration used by the examples.<br />
        This component comes as an external plugin, so, in order to use it, you first need to install it as a dependency:
        <Block>
          <StyledCode>npm install @mcastiello/pixi-reactive-particles</StyledCode>
          <br />
          or
          <br />
          <StyledCode>pnpm add @mcastiello/pixi-reactive-particles</StyledCode>
        </Block>
        The configuration required by the component can be generated using this online tool:{' '}
        <StyledLink href={'https://pixijs.io/pixi-particles-editor/#pixieDust'} text={'PixiParticleEditor'} external target={'_blank'} />{' '}
        (which is provided by the plugin developer).
      </StyledIntroduction>
      <Block>
        <PixiParticlesExample />
      </Block>
      <Block>
        <CodeViewer src={'./static/examples/PixiParticlesExample.tsx'} />
      </Block>
      <StyledIntroduction>
        The following is the content of <StyledCode>./thruster.json</StyledCode>:
      </StyledIntroduction>
      <Block>
        <CodeViewer src={'./static/examples/thruster.json'} />
      </Block>
      <StyledSectionTitle>Properties</StyledSectionTitle>
      <PropsTable props={props} />
    </>
  );
};

export default PixiParticlesDoc;
