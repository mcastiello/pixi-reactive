import React, { CSSProperties, useContext, useEffect, useState } from 'react';
import { ParentContext, PropsContext } from '../contexts';
import { usePropsContext } from '../hooks';
import { PixiHtmlContainerProps } from '../props';
import { Overflow } from '../types';

const childStyle: CSSProperties = {
  pointerEvents: 'auto'
}

/** Positions regular DOM content over its Pixi parent using the parent's world transform and clips it according to the requested overflow. */
const PixiHtmlContainer: React.FC<React.PropsWithChildren<PixiHtmlContainerProps>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiHtmlContainerProps>(props);
  const { properties } = propsContext;
  const { left, top, transform, width, height, parent } = useContext(ParentContext);
  const { id, overflow = Overflow.All } = properties;
  const [style, setStyle] = useState<CSSProperties>({});
  const [active, setActive] = useState(false);

  useEffect(/** Converts the parent transform and overflow to CSS. */ () => {
    if (transform) {
      const newStyle: CSSProperties = {
        display: 'inline-block',
        position: 'absolute',
        transform: `matrix(${transform.join(',')})`,
        width,
        height,
        top,
        left
      };

      switch (overflow) {
        case Overflow.Horizontal:
          newStyle.overflowY = 'hidden';
          break;
        case Overflow.Vertical:
          newStyle.overflowX = 'hidden';
          break;
        case Overflow.None:
          newStyle.overflow = 'hidden';
      }

      setStyle(newStyle);
    }
  }, [transform, width, height, left, top, overflow]);

  useEffect(/** Shows the overlay once its parent has usable bounds. */ () => {
    setActive(!!transform && !!parent.parent && width > 1 && height > 1);
  }, [transform, width, height, parent.parent]);

  return active ? (
    <div id={id} className={parent.label} style={style}>
      <PropsContext.Provider value={propsContext}><div style={childStyle}>{children}</div></PropsContext.Provider>
    </div>
  ) : null;
};

export default PixiHtmlContainer;
