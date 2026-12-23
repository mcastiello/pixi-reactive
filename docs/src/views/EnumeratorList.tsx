import React, { useEffect, useState } from 'react';
import CodeViewer from './CodeViewer';
import { StyledCode } from './PropsTable';
import { StyledIntroduction, StyledLink, StyledTitle } from './StyledComponents';

/** Lists named enum values as TypeScript examples with an optional reference link. */
const EnumeratorList: React.FC<{ name: string; enumerator: any; src?: string; packageName?: string }> = ({
  name,
  enumerator,
  src,
  packageName = '@mcastiello/pixi-reactive',
}) => {
  const [code, setCode] = useState('');

  useEffect(/** Builds snippets for named members of the displayed enum. */ () => {
    const codeLines = Object.keys(enumerator)
      .filter(/** Skips the reverse mappings in numeric TypeScript enums. */ (item) => !/^\d+$/.test(item))
      .map(/** Formats one enum constant and its resolved value as TypeScript source. */ (item) => `const ${item.toLowerCase()} = ${name}.${item}; // ${enumerator[item]}`);
    setCode(`import { ${name} } from '${packageName}';\n\n${codeLines.join('\n')}`);
  }, [name, enumerator, packageName]);

  return (
    <>
      <StyledTitle>{name} Enumerator</StyledTitle>
      {src && (
        <StyledIntroduction>
          You can find more information about <StyledCode>{name}</StyledCode> at the following{' '}
          <StyledLink href={src} text={'link'} external target={'_blank'} />.
        </StyledIntroduction>
      )}
      <CodeViewer>{code}</CodeViewer>
    </>
  );
};

export default EnumeratorList;
