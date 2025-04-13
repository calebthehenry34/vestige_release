import React from 'react';
import { Shaders, Node, GLSL } from 'gl-react';

const shaders = Shaders.create({
  brannan: {
    frag: GLSL`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D t;
      
      void main() {
        vec4 color = texture2D(t, uv);
        vec3 rgb = color.rgb;
        
        // Brannan-like filter effect
        rgb = vec3(
          rgb.r * 1.4,
          rgb.g * 1.2,
          rgb.b * 0.9
        );
        
        // Add sepia tone
        float r = rgb.r * 0.393 + rgb.g * 0.769 + rgb.b * 0.189;
        float g = rgb.r * 0.349 + rgb.g * 0.686 + rgb.b * 0.168;
        float b = rgb.r * 0.272 + rgb.g * 0.534 + rgb.b * 0.131;
        
        gl_FragColor = vec4(r, g, b, color.a);
      }
    `
  },
  valencia: {
    frag: GLSL`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D t;
      
      void main() {
        vec4 color = texture2D(t, uv);
        vec3 rgb = color.rgb;
        
        // Valencia-like filter effect
        rgb = vec3(
          rgb.r * 1.08,
          rgb.g * 1.05,
          rgb.b * 1.02
        );
        
        // Add warm tone
        rgb.r += 0.1;
        rgb.g += 0.05;
        
        gl_FragColor = vec4(rgb, color.a);
      }
    `
  }
});

interface FilterProps {
  children: React.ReactNode;
  filter: 'brannan' | 'valencia' | 'none';
}

export const InstagramFilter: React.FC<FilterProps> = ({ children, filter }) => {
  if (filter === 'none') return <>{children}</>;

  return (
    <Node
      shader={filter === 'brannan' ? shaders.brannan : shaders.valencia}
    >
      {children}
    </Node>
  );
};
