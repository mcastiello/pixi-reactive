import { Icon, View } from 'framework7-react';
import React, { CSSProperties, ReactElement, useEffect, useRef, useState } from 'react';
import { getBreadCrumbs, getComponentUrl, Pages, PageState, RouteType } from '../pages';
import { StyledLink, StyledContainer, StyledContent } from './StyledComponents';

/** Builds links for ancestors and a plain label for the active page. */
const getBreadCrumbsLinks = async (crumbs: Pages[]) => {
  const items: ReactElement[] = [];

  for (let i = 0; i < crumbs.length; i++) {
    const crumb = crumbs[i] as Pages;
    const path = await getComponentUrl(crumb);

    items.push(
      i === crumbs.length - 1 ? (
        <span key={crumb}>{crumb}</span>
      ) : (
        <StyledLink href={`#${path}`} key={crumb} text={crumb} external>
          <Icon slot={'after'} f7={'chevron_right'} color={'white'} size={12} />
        </StyledLink>
      )
    );
  }

  return items;
};

/** Shows the ancestor links for the active page when it has a parent. */
const BreadCrumb: React.FC<PageState> = ({ page }) => {
  const [crumbs, setCrumbs] = useState<Pages[]>([]);
  const [items, setItems] = useState<ReactElement[]>([]);

  useEffect(/** Refreshes the ancestor list when the active page changes. */ () => {
    getBreadCrumbs(page).then(setCrumbs);
  }, [page]);

  useEffect(/** Rebuilds breadcrumb links when the ancestor list changes. */ () => {
    getBreadCrumbsLinks(crumbs).then(setItems);
  }, [crumbs]);

  return <>{items.length > 1 ? <div>{items}</div> : null}</>;
};

/** Renders the active documentation page in the Framework7 view beneath its breadcrumbs. */
const Content: React.FC<PageState & { hash?: string; style: CSSProperties; routes: RouteType[] }> = ({ page, style, routes, hash }) => {
  const view = useRef<View>(null);
  const [path, setPath] = useState<string | undefined>();

  useEffect(/** Navigates the mounted Framework7 view when the requested path changes. */ () => {
    const router = view?.current?.f7View?.router;
    const component = view?.current?.f7View?.$el;

    if (router && component && path) {
      // Documentation routes return fragments, so clear the previous fragment before navigating.
      component.empty();
      router.navigate(path);
    }
  }, [path, view]);

  useEffect(/** Converts a browser fragment into a Framework7 route path. */ () => {
    if (hash) {
      setPath(hash.replace(/^#/, '') || '/index/');
    }
  }, [hash]);

  return (
    <StyledContainer style={style}>
      <BreadCrumb page={page} />
      <StyledContent main url={hash} routes={routes} ref={view} animate={false} />
    </StyledContainer>
  );
};

export default Content;
