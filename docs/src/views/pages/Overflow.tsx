import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { Overflow } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the Overflow enum. */
const OverflowDoc: React.FC = () => {
  return <EnumeratorList name={'Overflow'} enumerator={Overflow} />;
};

export default OverflowDoc;
