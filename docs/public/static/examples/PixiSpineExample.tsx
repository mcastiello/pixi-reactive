import { useState } from 'react';
import { PixiCanvas } from '@mcastiello/pixi-reactive';
import { PixiSpine } from '@mcastiello/pixi-reactive-spine';

const textures = {
  beaconSkeleton: './static/assets/spine-beacon/beacon.json',
  beaconAtlas: './static/assets/spine-beacon/beacon.atlas',
};

/** Plays the Beacon hover loop and keeps the rig centered on the canvas. */
export function Beacon() {
  const [size, setSize] = useState({ width: 0, height: 0 });

  return (
    <PixiCanvas height={240} textures={textures} onResize={setSize}>
      <PixiSpine
        resource="beaconSkeleton"
        atlas="beaconAtlas"
        animation="hover"
        x={size.width / 2}
        y={size.height / 2}
        loop
      />
    </PixiCanvas>
  );
}
