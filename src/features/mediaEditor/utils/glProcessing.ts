import React from 'react';
import { Dimensions } from 'react-native';
import { Surface } from 'gl-react-native';
import { Shaders, Node, GLSL, NodeProps } from 'gl-react';
import { MediaAdjustments } from './types';

// Define shaders for image adjustments
export const shaders = Shaders.create({
  adjustments: {
    frag: GLSL`
      precision highp float;
      varying vec2 uv;
      uniform sampler2D t;
      uniform float brightness;
      uniform float contrast;
      uniform float saturation;
      uniform float temperature;
      uniform float tint;
      uniform float highlights;
      uniform float shadows;
      uniform float sharpness;
      uniform float vignette;

      vec3 rgb2hsv(vec3 c) {
        vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
        vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
        vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
        float d = q.x - min(q.w, q.y);
        float e = 1.0e-10;
        return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + e)), d / (q.x + e), q.x);
      }

      vec3 hsv2rgb(vec3 c) {
        vec4 K = vec4(1.0, 2.0 / 3.0, 1.0 / 3.0, 3.0);
        vec3 p = abs(fract(c.xxx + K.xyz) * 6.0 - K.www);
        return c.z * mix(K.xxx, clamp(p - K.xxx, 0.0, 1.0), c.y);
      }

      void main() {
        vec4 color = texture2D(t, uv);
        vec3 rgb = color.rgb;

        // Brightness
        rgb = rgb * (1.0 + brightness);

        // Contrast
        rgb = ((rgb - 0.5) * (1.0 + contrast)) + 0.5;

        // Saturation
        vec3 hsv = rgb2hsv(rgb);
        hsv.y *= (1.0 + saturation);
        rgb = hsv2rgb(hsv);

        // Temperature
        rgb.r += temperature;
        rgb.b -= temperature;

        // Tint
        rgb.g += tint;

        // Highlights and shadows
        float luminance = dot(rgb, vec3(0.2126, 0.7152, 0.0722));
        vec3 highlights_adj = mix(rgb, vec3(1.0), highlights * step(0.5, luminance));
        vec3 shadows_adj = mix(rgb, vec3(0.0), -shadows * step(luminance, 0.5));
        rgb = highlights_adj + shadows_adj;

        // Vignette
        vec2 position = uv - 0.5;
        float dist = length(position);
        float vig = 1.0 - dist * vignette;
        rgb *= vig;

        // Sharpness (using a simple 3x3 kernel)
        if (sharpness != 0.0) {
          vec2 onePixel = vec2(1.0) / vec2(textureSize(t, 0));
          vec3 neighbors = 
            texture2D(t, uv + onePixel * vec2(-1.0, -1.0)).rgb +
            texture2D(t, uv + onePixel * vec2( 0.0, -1.0)).rgb +
            texture2D(t, uv + onePixel * vec2( 1.0, -1.0)).rgb +
            texture2D(t, uv + onePixel * vec2(-1.0,  0.0)).rgb +
            texture2D(t, uv + onePixel * vec2( 1.0,  0.0)).rgb +
            texture2D(t, uv + onePixel * vec2(-1.0,  1.0)).rgb +
            texture2D(t, uv + onePixel * vec2( 0.0,  1.0)).rgb +
            texture2D(t, uv + onePixel * vec2( 1.0,  1.0)).rgb;
          vec3 sharpen = rgb * 9.0 - neighbors;
          rgb = mix(rgb, sharpen, sharpness);
        }

        gl_FragColor = vec4(clamp(rgb, 0.0, 1.0), color.a);
      }
    `
  }
});

interface AdjustmentsNodeProps {
  texture: any;
  adjustments: MediaAdjustments;
}

const AdjustmentsNode = React.memo(function AdjustmentsNode({ texture, adjustments }: AdjustmentsNodeProps) {
  return React.createElement(Node, {
    shader: shaders.adjustments,
    uniforms: {
      t: texture,
      brightness: adjustments.brightness,
      contrast: adjustments.contrast,
      saturation: adjustments.saturation,
      temperature: adjustments.temperature,
      tint: adjustments.tint,
      highlights: adjustments.highlights,
      shadows: adjustments.shadows,
      sharpness: adjustments.sharpness,
      vignette: adjustments.vignette,
    }
  });
});

/**
 * Process image with GL shaders
 */
export function processWithGL(
  surface: Surface,
  texture: any,
  adjustments: MediaAdjustments
): Promise<string> {
  return new Promise((resolve, reject) => {
    try {
      const node = React.createElement(AdjustmentsNode, {
        texture,
        adjustments,
      });

      surface.draw(node);
      
      (surface as any).captureAsBlob()
        .then((blob: Blob) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        })
        .catch(reject);
    } catch (error) {
      reject(error);
    }
  });
}

/**
 * Apply GL-based adjustments to an image
 */
export async function applyGLAdjustments(
  uri: string,
  adjustments: MediaAdjustments,
  dimensions: { width: number; height: number }
): Promise<string> {
  try {
    // Wait for shaders to be compiled
    await initializeGL();

    // Create GL surface
    const surface = new Surface({
      width: dimensions.width,
      height: dimensions.height,
      pixelRatio: 1,
    });

    // Wait for surface to be ready
    await new Promise<void>((resolve, reject) => {
      let attempts = 0;
      const maxAttempts = 20; // 1 second total (20 * 50ms)
      
      const checkReady = () => {
        attempts++;
        if ((surface as any).isReady) {
          resolve();
        } else if (attempts >= maxAttempts) {
          reject(new Error('GL Surface failed to initialize'));
        } else {
          setTimeout(checkReady, 50);
        }
      };
      checkReady();
    });

    // Load image as texture
    const texture = await (surface as any).loadTexture(uri);

    // Process with GL shaders
    const result = await processWithGL(surface, texture, adjustments);

    // Clean up
    (surface as any).destroy();

    return result;
  } catch (error) {
    console.error('Error applying GL adjustments:', error);
    return uri;
  }
}

/**
 * Initialize GL resources
 */
export async function initializeGL(): Promise<void> {
  try {
    // Pre-compile shaders
    // Note: gl-react handles shader compilation internally, we just need to ensure
    // the shaders object is properly created
    if (!shaders.adjustments) {
      console.error('Shaders not properly created');
      throw new Error('Shaders not properly created');
    }
    console.log('Shaders initialized successfully');
  } catch (error) {
    console.error('Error initializing GL:', error);
    throw error; // Re-throw to handle in GLContext
  }
}

/**
 * Clean up GL resources
 */
export function cleanupGL(): void {
  try {
    // Clean up any GL resources
  } catch (error) {
    console.error('Error cleaning up GL:', error);
  }
}
