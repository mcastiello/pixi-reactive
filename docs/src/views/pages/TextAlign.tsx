import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TextAlign } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the TextAlign enum. */
const TextAlignDoc: React.FC = () => {
  return <EnumeratorList name={'TextAlign'} enumerator={TextAlign} src={'https://developer.mozilla.org/en-US/docs/Web/CSS/text-align'} />;
};

export default TextAlignDoc;
