import React, { ReactElement, useEffect, useState } from 'react';
import { getComponentUrl, getPageChildren, PageIndexProps, Pages } from '../pages';
import { StyledTitle, IndexComponentLink } from './StyledComponents';

/** Creates the link list for the requested documentation section. */
const buildIndex = async (page: Pages) => {
  const items: ReactElement[] = [];
  const pages = await getPageChildren(page);

  for (let i = 0; i < pages.length; i++) {
    const url = await getComponentUrl(pages[i]);

    items.push(<IndexComponentLink href={`#${url}`} key={pages[i]} text={pages[i]} external />);
  }

  return items;
};

/** Displays a section index and its optional title. */
const PageIndex: React.FC<PageIndexProps> = ({ page, showTitle = true }) => {
  const [links, setLinks] = useState<ReactElement[]>([]);

  useEffect(/** Refreshes the section links when the index changes. */ () => {
    buildIndex(page).then(setLinks);
  }, [page]);

  return (
    <>
      {showTitle && <StyledTitle>{`All ${page}`}</StyledTitle>}
      {links}
    </>
  );
};

export default PageIndex;
