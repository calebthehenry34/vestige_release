import { ColorTransformMatrix, toMatrix, multiplyMatrixElements } from './types';

export const createMatrix = (elements: number[]): ColorTransformMatrix => {
  const result = [...elements];
  while (result.length < 20) {
    result.push(0);
  }
  return toMatrix(result.slice(0, 20));
};

export const multiplyMatrices = multiplyMatrixElements;

export const IDENTITY_MATRIX: ColorTransformMatrix = toMatrix([
  1, 0, 0, 0, 0,
  0, 1, 0, 0, 0,
  0, 0, 1, 0, 0,
  0, 0, 0, 1, 0
]);

export const createBrightnessMatrix = (value: number): ColorTransformMatrix => toMatrix([
  value, 0, 0, 0, 0,
  0, value, 0, 0, 0,
  0, 0, value, 0, 0,
  0, 0, 0, 1, 0
]);

export const createContrastMatrix = (value: number): ColorTransformMatrix => {
  const v = value;
  const o = -0.5 * value + 0.5;
  return toMatrix([
    v, 0, 0, 0, o,
    0, v, 0, 0, o,
    0, 0, v, 0, o,
    0, 0, 0, 1, 0
  ]);
};

export const createSaturationMatrix = (value: number): ColorTransformMatrix => {
  const x = ((1 - value) * 0.3086 + value);
  const y = ((1 - value) * 0.6094);
  const z = ((1 - value) * 0.082);
  return toMatrix([
    x, y, z, 0, 0,
    y, x, z, 0, 0,
    z, y, x, 0, 0,
    0, 0, 0, 1, 0
  ]);
};
