import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { FontWeight } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the FontWeight enum. */
const FontWeightDoc: React.FC = () => {
  return <EnumeratorList name={'FontWeight'} enumerator={FontWeight} src={'https://developer.mozilla.org/en-US/docs/Web/CSS/font-weight'} />;
};

export default FontWeightDoc;
