import React, { useEffect, useState } from 'react';
import { PrismLight as SyntaxHighlighter } from 'react-syntax-highlighter';
import tsx from 'react-syntax-highlighter/dist/esm/languages/prism/tsx';
import { darcula } from 'react-syntax-highlighter/dist/esm/styles/prism';

SyntaxHighlighter.registerLanguage('tsx', tsx);

/** Highlights inline code or a source file fetched from the documentation assets. */
const CodeViewer: React.FC<{src?: string, children?: string | number}> = ({ src, children = '' }) => {
  const [code, setCode] = useState(children);

  useEffect(/** Loads an external code snippet when its asset URL changes. */ () => {
    if (src) {
      fetch(src).then(/** Reads the snippet response as text for syntax highlighting. */ response => response.text()).then(/** Displays the fetched snippet after the response body has loaded. */ text => setCode(text));
    }
  }, [src]);

  useEffect(/** Keeps the rendered snippet synchronized with inline code. */ () => {
    if (children) {
      setCode(children);
    }
  }, [children]);

  return (
    <SyntaxHighlighter style={darcula} language={'tsx'} showLineNumbers>
      {String(code)}
    </SyntaxHighlighter>
  );
};

export default CodeViewer;
