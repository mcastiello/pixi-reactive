import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { Easing } from '@mcastiello/pixi-reactive-tween';

/** Lists the named values and examples for the Easing enum. */
const EasingDoc: React.FC = () => {
  return (
    <EnumeratorList
      name={'Easing'}
      enumerator={Easing}
      packageName="@mcastiello/pixi-reactive-tween"
      src={'https://greensock.com/docs/v3/Eases'}
    />
  );
};

export default EasingDoc;
