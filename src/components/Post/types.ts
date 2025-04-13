// Type definition for color transform matrix (4x5 matrix = 20 elements)
export type ColorTransformMatrix = number[];

// Helper function to convert array to matrix
export function toMatrix(arr: number[]): ColorTransformMatrix {
  if (arr.length !== 20) {
    throw new Error('Matrix must have exactly 20 elements');
  }
  return [...arr];
}

// Helper function to ensure matrix is valid for ColorMatrix component
export function asMatrix(matrix: ColorTransformMatrix | undefined): any {
  const defaultMatrix = [
    1, 0, 0, 0, 0,
    0, 1, 0, 0, 0,
    0, 0, 1, 0, 0,
    0, 0, 0, 1, 0
  ];

  const matrixToUse = matrix || defaultMatrix;
  return matrixToUse;
}

// Helper function to get matrix element
export function getMatrixElement(matrix: ColorTransformMatrix, row: number, col: number): number {
  return matrix[row * 5 + col];
}

// Helper function to multiply matrices
export function multiplyMatrixElements(m1: ColorTransformMatrix, m2: ColorTransformMatrix): ColorTransformMatrix {
  const result: number[] = [];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 5; j++) {
      let sum = 0;
      for (let k = 0; k < 5; k++) {
        sum += getMatrixElement(m1, i, k) * getMatrixElement(m2, k, j);
      }
      result.push(sum);
    }
  }
  return result;
}
