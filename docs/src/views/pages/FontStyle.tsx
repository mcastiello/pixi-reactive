import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { FontStyle } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the FontStyle enum. */
const FontStyleDoc: React.FC = () => {
  return <EnumeratorList name={'FontStyle'} enumerator={FontStyle} src={'https://developer.mozilla.org/en-US/docs/Web/CSS/font-style'} />;
};

export default FontStyleDoc;
