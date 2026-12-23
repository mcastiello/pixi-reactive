import React, { useEffect, useState } from 'react';
import { getComponentUrl, Pages } from '../pages';
import { StyledComponentLink } from './StyledComponents';

/** Links a documented component or type name to its hash route. */
const ComponentLink: React.FC<{ page: Pages; className?: string }> = ({ page, className }) => {
  const [url, setUrl] = useState<string | undefined>();

  useEffect(/** Resolves the destination fragment when the documented page changes. */ () => {
    getComponentUrl(page).then(/** Prefixes the resolved route to link within the GitHub Pages site. */ (url) => setUrl(`#${url}`));
  }, [page]);

  return <StyledComponentLink className={className} href={url} key={page} text={page} external />;
};

export default ComponentLink;
