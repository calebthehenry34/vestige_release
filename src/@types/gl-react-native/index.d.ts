declare module 'gl-react-native' {
  import { Component } from 'react';

  export interface SurfaceProps {
    width: number;
    height: number;
    pixelRatio?: number;
    onLoad?: () => void;
    preload?: boolean;
  }

  export interface TextureLoadOptions {
    yflip?: boolean;
    premultipliedAlpha?: boolean;
  }

  export interface TextureResult {
    width: number;
    height: number;
    data: any;
  }

  export class Surface extends Component<SurfaceProps> {
    captureAsBlob(): Promise<Blob>;
    loadTexture(uri: string, options?: TextureLoadOptions): Promise<TextureResult>;
    draw(node: React.ReactNode): void;
    flush(): void;
    destroy(): void;
  }

  export interface GLViewProps extends SurfaceProps {
    children?: React.ReactNode;
    style?: any;
  }

  export class GLView extends Component<GLViewProps> {}
}
