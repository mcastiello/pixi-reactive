import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TweenDirection } from '@mcastiello/pixi-reactive-tween';

/** Lists the named values and examples for the TweenDirection enum. */
const TweenDirectionDoc: React.FC = () => {
  return (
    <EnumeratorList
      name={'TweenDirection'}
      enumerator={TweenDirection}
      packageName="@mcastiello/pixi-reactive-tween"
    />
  );
};

export default TweenDirectionDoc;
