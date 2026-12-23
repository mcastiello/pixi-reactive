import React from 'react';
import EnumeratorList from '../EnumeratorList';
import { TextBaseline } from '@mcastiello/pixi-reactive';

/** Lists the named values and examples for the TextBaseline enum. */
const TextBaselineDoc: React.FC = () => {
  return (
    <EnumeratorList
      name={'TextBaseline'}
      enumerator={TextBaseline}
      src={'https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/textBaseline'}
    />
  );
};

export default TextBaselineDoc;
