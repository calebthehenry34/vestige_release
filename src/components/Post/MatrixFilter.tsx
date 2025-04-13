import React from 'react';
import { Image, ImageProps } from 'react-native';
import { ColorMatrix } from 'react-native-image-filter-kit';
import type { ColorTransformMatrix } from './types';

type MatrixFilterProps = {
  matrix?: ColorTransformMatrix;
  imageProps: Omit<ImageProps, 'children'>;
};

export const MatrixFilter: React.FC<MatrixFilterProps> = ({ matrix, imageProps }) => {
  const matrixArray = matrix ? [...matrix] : [
    1, 0, 0, 0, 0,
    0, 1, 0, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 0, 1, 0
  ];

  return (
    <ColorMatrix
      matrix={matrixArray as [
        number, number, number, number, number,
        number, number, number, number, number,
        number, number, number, number, number,
        number, number, number, number, number
      ]}
      extractImageEnabled={true}
      image={<Image {...imageProps} />}
    />
  );
};
