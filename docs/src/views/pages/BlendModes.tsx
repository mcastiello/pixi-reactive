import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { BlendModes } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the BlendModes enum. */
const BlendModesDoc: React.FC = () => {
  return <EnumeratorList name={'BlendModes'} enumerator={BlendModes} src={'https://en.wikipedia.org/wiki/Blend_modes'} />;
};

export default BlendModesDoc;
