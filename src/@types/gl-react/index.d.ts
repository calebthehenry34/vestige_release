declare module 'gl-react' {
  import { Component } from 'react';

  export interface ShaderDefinition {
    frag: string;
  }

  export interface Shaders {
    create(shaders: { [key: string]: ShaderDefinition }): { [key: string]: Shader };
  }

  export const Shaders: Shaders;

  export interface Shader {
    compile(): Promise<void>;
  }

  export interface NodeProps {
    shader: Shader;
    uniforms: { [key: string]: any };
  }

  export class Node extends Component<NodeProps> {}

  export const GLSL: (strings: TemplateStringsArray, ...values: any[]) => string;
}
