import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { SpecialKeys } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the SpecialKeys enum. */
const SpecialKeysDoc: React.FC = () => {
  return <EnumeratorList name={'SpecialKeys'} enumerator={SpecialKeys} />;
};

export default SpecialKeysDoc;
