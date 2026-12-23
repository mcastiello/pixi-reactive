import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TextWhiteLine } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the TextWhiteLine enum. */
const TextWhiteLineDoc: React.FC = () => {
  return <EnumeratorList name={'TextWhiteLine'} enumerator={TextWhiteLine} />;
};

export default TextWhiteLineDoc;
