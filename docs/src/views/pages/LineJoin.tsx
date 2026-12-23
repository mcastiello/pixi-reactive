import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { LineJoin } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the LineJoin enum. */
const LineJoinDoc: React.FC = () => {
  return (
    <EnumeratorList
      name={'LineJoin'}
      enumerator={LineJoin}
      src={'https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/lineJoin'}
    />
  );
};

export default LineJoinDoc;
