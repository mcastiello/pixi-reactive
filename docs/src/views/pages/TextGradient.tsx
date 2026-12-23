import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TextGradient } from 'pixi-reactive';

/** Lists the named values and examples for the TextGradient enum. */
const TextGradientDoc: React.FC = () => {
  return <EnumeratorList name={'TextGradient'} enumerator={TextGradient} />;
};

export default TextGradientDoc;
