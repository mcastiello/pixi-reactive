import type { Preview } from '@storybook/react-vite';
import Framework7 from 'framework7/framework7.esm.bundle';
import Framework7React, { F7App } from 'framework7-react';
import * as PIXI from 'pixi.js';
import 'framework7/css/framework7.bundle.min.css';
import 'framework7-icons/css/framework7-icons.css';
import '../src/index.css';

Object.assign(window, { PIXI });
Framework7.use(Framework7React);

const preview: Preview = {
  decorators: [/** Mounts each example in the docs theme with the example’s canvas height. */ (Story, { parameters }) => (
    <F7App>
      <div style={{
        background: 'var(--background-color)',
        color: 'white',
        height: parameters.canvasHeight ?? 300,
        position: 'relative',
      }}>
        <Story />
      </div>
    </F7App>
  )],
};

export default preview;
