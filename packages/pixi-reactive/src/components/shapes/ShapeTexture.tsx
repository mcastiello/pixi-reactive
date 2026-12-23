import React, { useContext, useEffect } from 'react';
import { PropsContext, ShapeTextureContext } from '../../contexts';
import { useLoadedTexture, usePropsContext, useTransformMatrix } from '../../hooks';
import { PixiTextureProps, UpdatableTextureType } from '../../props';
import { TransformType } from '../../types';
import PixiTexture from '../PixiTexture';

/** Loads or selects the texture for a shape style and supplies its placement matrix in drawing coordinates. */
const ShapeTexture: React.FC<React.PropsWithChildren<PixiTextureProps & TransformType & UpdatableTextureType>> = ({ children, ...props }) => {
  const propsContext = usePropsContext<PixiTextureProps & TransformType & UpdatableTextureType>(props);
  const { properties } = propsContext;
  const { name, src, onLoad, texture, x, y, pivotX, pivotY, scaleX, scaleY, rotation, skewX, skewY } = properties;
  const { setTexture, setMatrix } = useContext(ShapeTextureContext);

  const loadedTexture = useLoadedTexture(texture);
  const matrix = useTransformMatrix(x, y, pivotX, pivotY, scaleX, scaleY, rotation, skewX, skewY);

  useEffect(/** Publishes the current source texture to its parent style. */ () => {
    setTexture(loadedTexture);

    return /** Clears the texture owned by this component. */ () => {
      setTexture(undefined);
    };
  }, [loadedTexture, setTexture]);

  useEffect(/** Publishes the updated coordinate transform to the fill or stroke. */ () => {
    setMatrix(matrix);

    return /** Clears the transform owned by this component. */ () => {
      setMatrix(undefined);
    };
  }, [matrix, setMatrix]);

  return (
    <PixiTexture name={name} src={src} onLoad={onLoad}>
      <PropsContext.Provider value={propsContext}>{children}</PropsContext.Provider>
    </PixiTexture>
  );
};

export default ShapeTexture;
