# Vertical Image Positioning in Vestige

## Problem Overview

Vestige was experiencing issues with vertical images (taller than they are wide) not displaying correctly. Specifically, when users cropped an image and selected a specific position (top, center, or bottom), the chosen positioning was not being preserved throughout the upload pipeline, causing images to display the wrong portion.

The issue involved multiple components of the image processing pipeline:

1. **Initial Capture**: In `PinturaEditor.tsx`, the crop position was correctly recorded but not consistently passed through the pipeline
2. **Processing Stage**: In `enhancedImageUtils.ts`, the `normalizeVerticalImage` function wasn't properly applying the position value
3. **Display Stage**: In `Post.tsx`, the rendered image wasn't respecting the position value

## Solution Implemented

Our comprehensive solution addresses all three stages of the pipeline:

### 1. Image Editor (`PinturaEditor.tsx`)

- The crop position is now captured on a -1 to 1 scale where:
  - `-1.0` represents top alignment
  - `0.0` represents center alignment
  - `1.0` represents bottom alignment
- This value is stored in both `translateY` and `cropPosition` properties for backward compatibility

### 2. Image Processing (`enhancedImageUtils.ts`)

- The `normalizeVerticalImage` function now correctly uses the position value to crop the image
- A completely new algorithm was implemented that:
  1. Calculates the maximum possible crop offset based on image dimensions
  2. Normalizes the -1 to 1 position value to a 0 to 1 scale
  3. Applies the position to determine the exact crop Y-coordinate
  4. Logs comprehensive diagnostics for easier debugging

### 3. Image Display (`Post.tsx`)

- The image rendering now uses React Native's `justifyContent` property to position images
- Different thresholds were established to determine positioning:
  - Values < -0.3 use `'flex-start'` (top alignment)
  - Values > 0.3 use `'flex-end'` (bottom alignment)
  - Values between -0.3 and 0.3 use `'center'` (center alignment)
- Switched from `ScalableImage` to standard React Native `Image` component for better positioning control

### 4. Post Review (`PostReviewScreen.tsx`)

- Now uses the same vertical position handling logic for all image types
- The unified approach ensures consistent behavior for:
  - Regular posts
  - Drafts
  - Scheduled posts

## Diagnostic Tools

To verify and debug vertical image positioning, we've created diagnostic tools:

1. `diagnosticVerticalTest.js` - Tests image processing with different positions
2. `run-vertical-diagnostic.sh` - Shell script to run the test and view results

To use the diagnostic tools:
```
cd vestige-mobile/src/tests
chmod +x run-vertical-diagnostic.sh
./run-vertical-diagnostic.sh
```

This will generate test images with different positioning values and open an HTML file displaying the results side by side.

## How Vertical Image Positioning Works

1. **User selects position** in Pintura editor by moving the crop window
2. **Editor captures position** as a value between -0.5 and 0.5 (from Pintura's internal system)
3. **Position is normalized** to a -1.0 to 1.0 scale for consistency across the app
4. During **image processing**:
   - The full original image dimensions are determined
   - The target aspect ratio is calculated (4:5, 9:16, etc.)
   - The crop dimensions are determined to achieve the target ratio
   - The Y-coordinate of the crop window is set based on the normalized position
5. During **image display**:
   - The position value determines which part of the image is visible
   - For vertical images, this creates the right "focus point" effect

## Common Issues & Troubleshooting

If vertical images still display incorrectly:

1. **Check the Logs**: Look for `[normalizeVerticalImage]` and `[Post]` logs to see position values
2. **Verify Aspect Ratio**: Ensure the image is being recognized as a vertical image (check `media.aspectRatio` value)
3. **Check Position Value**: Confirm `cropPosition` or `translateY` is being correctly passed through the pipeline
4. **Run Diagnostics**: Use the diagnostic tools to verify the processing stage is working correctly

## Example Values

- Portrait image (4:5), top positioned: `cropPosition: -1.0`
- Portrait image (4:5), center positioned: `cropPosition: 0.0`
- Portrait image (4:5), bottom positioned: `cropPosition: 1.0`
- Story format (9:16), top positioned: `cropPosition: -1.0`

## Implementation Notes

- All vertical aspect ratios (9:16, 4:5, 7:12) are handled consistently
- Values between the defined thresholds allow for subtle positioning variations
- Both `translateY` and `cropPosition` fields are supported for backward compatibility
