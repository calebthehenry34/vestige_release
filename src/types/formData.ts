// React Native specific FormData types
export interface RNFormDataValue {
  uri: string;
  name: string;
  type: string;
}

// Custom type for React Native FormData
export interface RNFormData {
  _parts: [string, RNFormDataValue][];
  append(name: string, value: string | Blob | RNFormDataValue): void;
  set(name: string, value: string | Blob | RNFormDataValue): void;
  delete(name: string): void;
  get(name: string): string | null;
  getAll(name: string): string[];
  has(name: string): boolean;
  forEach(callback: (value: string, key: string, parent: FormData) => void): void;
  entries(): IterableIterator<[string, string]>;
  keys(): IterableIterator<string>;
  values(): IterableIterator<string>;
  [Symbol.iterator](): IterableIterator<[string, string]>;
}

// Type guard to check if a value is RNFormData
export function isRNFormData(value: any): value is RNFormData {
  return value && '_parts' in value && 'append' in value;
}
