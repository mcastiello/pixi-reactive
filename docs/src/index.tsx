import 'framework7/css/framework7.bundle.min.css';
import './index.css';
import 'framework7-icons/css/framework7-icons.css';
import * as PIXI from 'pixi.js';
import { createRoot } from 'react-dom/client';
import Framework7 from 'framework7/framework7.esm.bundle';
import Framework7React, { F7App } from 'framework7-react';
import Docs from './Docs';
import { loadRoutes } from './pages';

Object.assign(window, { PIXI });
Framework7.use(Framework7React);

const root = createRoot(document.getElementById('root')!);

loadRoutes().then(/** Mounts the application after the Framework7 route table is ready. */ (routes) => {
  root.render(
    <F7App params={{ routes }}>
      <Docs routes={routes} />
    </F7App>
  );
});
