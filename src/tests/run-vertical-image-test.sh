#!/bin/bash

# Run the vertical image test with some different test images

# Create directory for outputs if it doesn't exist
mkdir -p vestige-mobile/src/tests/temp

echo "=== Running Vertical Image Position Test ==="
echo "This test verifies that vertical image positioning works correctly"
echo ""

echo "=== Test 1: Default Vertical Image ==="
node vestige-mobile/src/tests/verticalImageTest.js

echo ""
echo "=== Test 2: Portrait Photo ==="
node vestige-mobile/src/tests/verticalImageTest.js "https://source.unsplash.com/random/1080x1920?portrait"

echo ""
echo "=== Test 3: Building (tall) ==="
node vestige-mobile/src/tests/verticalImageTest.js "https://source.unsplash.com/random/1080x1920?building"

echo ""
echo "IMPORTANT: The generated test files are in vestige-mobile/src/tests/temp"
echo "To verify the fix works in production:"
echo "1. Take a portrait/vertical photo in the app"
echo "2. In the editor, position the crop at different heights (top, center, bottom)"
echo "3. The posted image should maintain your selected crop position"
echo "4. Test drafts and scheduled posts to ensure they also maintain crop position"
