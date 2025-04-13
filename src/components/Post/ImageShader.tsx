import { Shaders, Node, GLSL } from 'gl-react';

const shaders = Shaders.create({
  imageShader: {
    frag: GLSL`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D t;
      uniform float brightness;
      uniform float contrast;
      uniform float saturation;

      const vec3 luminanceWeighting = vec3(0.2125, 0.7154, 0.0721);

      vec3 adjustSaturation(vec3 color, float adjustment) {
        vec3 luminance = vec3(dot(color, luminanceWeighting));
        return mix(luminance, color, adjustment);
      }

      void main() {
        vec4 color = texture2D(t, uv);
        vec3 rgb = color.rgb;
        
        // Apply brightness
        rgb = rgb * brightness;
        
        // Apply contrast
        rgb = ((rgb - 0.5) * contrast) + 0.5;
        
        // Apply saturation
        rgb = adjustSaturation(rgb, saturation);
        
        gl_FragColor = vec4(rgb, color.a);
      }
    `
  }
});

interface ImageShaderProps {
  children: React.ReactNode;
  brightness?: number;
  contrast?: number;
  saturation?: number;
}

export const ImageShader: React.FC<ImageShaderProps> = ({
  children,
  brightness = 1.0,
  contrast = 1.0,
  saturation = 1.0
}) => {
  return (
    <Node
      shader={shaders.imageShader}
      uniforms={{
        brightness,
        contrast,
        saturation,
      }}
    >
      {children}
    </Node>
  );
};
