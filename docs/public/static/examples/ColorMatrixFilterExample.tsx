import React, { useCallback, useReducer, useState } from 'react';
import { PixiCanvas, PixiSprite, PixiTilingSprite, ColorMatrixFilter, NegativeEffect, HueEffect } from '@mcastiello/pixi-reactive';

const textures = {
  galaxy: './static/assets/galaxy.png',
  ship: './static/assets/spaceship.png'
};

const ColorMatrixFilterExample: React.FC<{ enabled: boolean }> = ({ enabled }) => {
  const [trackSize, setTrackSize] = useState(0);
  const resize = useCallback((size: { width: number }) => setTrackSize(size.width + 300), []);
  const reducer = useCallback((position: number) => (position + 1) % trackSize, [trackSize]);
  const [position, update] = useReducer(reducer, 0);

  return (
    <PixiCanvas textures={textures} onUpdate={update} onResize={resize}>
      <PixiTilingSprite texture={'galaxy'} />
      <PixiSprite texture={'ship'} x={position - 150} alignY={0.5}>
        <ColorMatrixFilter enabled={enabled}>
          <NegativeEffect />
          <HueEffect rotation={45} />
        </ColorMatrixFilter>
      </PixiSprite>
    </PixiCanvas>
  );
};
