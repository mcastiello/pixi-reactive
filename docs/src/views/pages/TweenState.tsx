import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TweenState } from '@mcastiello/pixi-reactive-tween';

/** Lists the named values and examples for the TweenState enum. */
const TweenStateDoc: React.FC = () => {
  return (
    <EnumeratorList
      name={'TweenState'}
      enumerator={TweenState}
      packageName="@mcastiello/pixi-reactive-tween"
    />
  );
};

export default TweenStateDoc;
