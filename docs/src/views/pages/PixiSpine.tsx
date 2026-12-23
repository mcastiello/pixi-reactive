import { Block } from 'framework7-react';
import { useCallback, useState } from 'react';
import { PixiCanvas } from '@mcastiello/pixi-reactive';
import { PixiSpine } from '@mcastiello/pixi-reactive-spine';
import CodeViewer from '../CodeViewer';
import PropsTable, { type PropsDefinition, StyledCode } from '../PropsTable';
import { StyledIntroduction, StyledLink, StyledSectionTitle, StyledTitle } from '../StyledComponents';

const textures = {
  beaconSkeleton: './static/assets/spine-beacon/beacon.json',
  beaconAtlas: './static/assets/spine-beacon/beacon.atlas',
};

const animations = { hover: 'Hover', scan: 'Scan' } as const;
type BeaconAnimation = keyof typeof animations;

/** Loads the original Beacon rig and lets readers switch between its two looping animations. */
export const PixiSpineExample = () => {
  const [animation, setAnimation] = useState<BeaconAnimation>('hover');
  const [paused, setPaused] = useState(false);
  const [ready, setReady] = useState(false);
  const [size, setSize] = useState({ width: 0, height: 0 });

  /** Enables playback controls once the skeleton and its attachments are ready. */
  const handleReady = useCallback(() => setReady(true), []);

  return (
    <>
      <PixiCanvas height={240} textures={textures} onResize={setSize}>
        <PixiSpine
          resource="beaconSkeleton"
          atlas="beaconAtlas"
          animation={animation}
          paused={paused}
          defaultMix={0.15}
          onReady={handleReady}
          x={size.width / 2}
          y={size.height / 2}
          loop
        />
      </PixiCanvas>
      <div role="group" aria-label="Beacon animation" style={{ display: 'flex', justifyContent: 'center', gap: 8 }}>
        {Object.keys(animations).map(/** Renders a toggle for one of the exported animation tracks. */ (key) => {
          const name = key as BeaconAnimation;
          return (
            <button
              key={name}
              className="button button-outline"
              type="button"
              aria-pressed={animation === name}
              disabled={!ready}
              onClick={/** Selects this animation for the existing skeleton. */ () => setAnimation(name)}
            >
              {animations[name]}
            </button>
          );
        })}
        <button
          className="button button-outline"
          type="button"
          aria-pressed={paused}
          disabled={!ready}
          onClick={/** Toggles playback without changing the selected animation. */ () => setPaused(!paused)}
        >
          Pause
        </button>
      </div>
    </>
  );
};

const props: PropsDefinition = [
  ['resource', false, 'string', 'null', 'Asset alias for a Spine 4.3 skeleton'],
  ['skeletonData', false, 'SkeletonData', 'null', 'Parsed skeleton data to pass directly instead of an asset alias'],
  ['atlas', false, 'string', 'null', 'Atlas asset alias required when `resource` refers to an exported skeleton file'],
  ['animation', false, 'string', 'null', 'Name of the animation to play'],
  ['loop', false, 'boolean', 'false', 'Whether the selected animation repeats'],
  ['paused', false, 'boolean', 'false', 'Whether to freeze the current pose and retain the playback position'],
  ['defaultMix', false, 'number', '0', 'Default crossfade duration in seconds when switching animations'],
  ['tracks', false, 'PixiSpineTrack[]', 'null', 'Independently configured tracks and queues that take precedence over the single animation props'],
  ['skin', false, 'string', 'null', 'Name of the skin to use'],
  ['trackIndex', false, 'number', '0', 'Animation track used to play the selected sequence'],
  ['speed', false, 'number', '1', 'Playback multiplier for the skeleton'],
  ['onReady', false, 'function', 'null', 'Receives the native Spine instance when the rig is attached and configured'],
];

/** Explains how to load a Spine 4.3 rig and displays the interactive Beacon example. */
const PixiSpineDoc = () => {
  return (
    <>
      <StyledTitle>PixiSpine</StyledTitle>
      <StyledIntroduction>
        <StyledCode>PixiSpine</StyledCode> plays skeletal animations through the{' '}
        <StyledLink href="https://esotericsoftware.com/spine-pixi" text="Spine runtime for PixiJS" external target="_blank" />.
        Install the add-on alongside Pixi Reactive.
        <Block>
          <StyledCode>npm install @mcastiello/pixi-reactive-spine</StyledCode>
          <br />
          or
          <br />
          <StyledCode>pnpm add @mcastiello/pixi-reactive-spine</StyledCode>
        </Block>
        Export a skeleton as JSON or binary data and a texture atlas from Spine 4.3. Keep the atlas and its page images in the same folder.
        Add the skeleton and atlas URLs to <StyledCode>PixiCanvas</StyledCode> and pass their aliases as{' '}
        <StyledCode>resource</StyledCode> and <StyledCode>atlas</StyledCode>. Use the animation name from your export to start playback.
      </StyledIntroduction>
      <StyledSectionTitle>Beacon demo</StyledSectionTitle>
      <StyledIntroduction>
        Switch between Hover and Scan to crossfade between loops on the same skeleton. Use Pause to hold or resume the current pose.
        The Beacon rig and artwork are original. The runtime is covered by the{' '}
        <StyledLink href="./static/assets/spine-beacon/LICENSE-spine-runtime.txt" text="Spine Runtimes License Agreement" external target="_blank" />.
      </StyledIntroduction>
      <Block>
        <PixiSpineExample />
      </Block>
      <Block>
        <CodeViewer src="./static/examples/PixiSpineExample.tsx" />
      </Block>
      <StyledSectionTitle>Properties</StyledSectionTitle>
      <PropsTable props={props} />
    </>
  );
};

export default PixiSpineDoc;
