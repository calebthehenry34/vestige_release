declare module 'gl-react-expo' {
  import { Component } from 'react';

  export interface SurfaceProps {
    style?: any;
    children?: React.ReactNode;
  }

  export class Surface extends Component<SurfaceProps> {}
}

declare module 'gl-react-image' {
  import { Component } from 'react';

  export interface ImageProps {
    source: { uri: string };
    resizeMode?: 'contain' | 'cover' | 'stretch';
    onLoad?: () => void;
  }

  export class Image extends Component<ImageProps> {}
}

declare module 'gl-react' {
  import { Component } from 'react';

  export interface NodeProps {
    children?: React.ReactNode;
    uniforms?: { [key: string]: any };
    shader?: any;
  }

  export class Node extends Component<NodeProps> {}
  
  export const Shaders: {
    create: (shaders: {
      [key: string]: {
        frag: string;
        vert?: string;
      };
    }) => { [key: string]: any };
  };

  export function GLSL(strings: TemplateStringsArray, ...values: any[]): string;
}
