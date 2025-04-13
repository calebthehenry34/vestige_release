#!/bin/bash

# Run the diagnostic test for vertical image positioning
echo "Running vertical image positioning diagnostic test..."

# Find the node executable path
NODE_PATH=$(which node)
if [ -z "$NODE_PATH" ]; then
  echo "Error: Node.js not found. Please make sure Node.js is installed."
  exit 1
fi

# Check if a test image path was provided
TEST_IMAGE=""
if [ "$1" != "" ]; then
  TEST_IMAGE="$1"
  echo "Using provided test image: $TEST_IMAGE"
else
  echo "Using default random image from Unsplash"
fi

# Create diagnostics directory if it doesn't exist
mkdir -p "$(dirname "$0")/diagnostics"

# Run the diagnostic test
$NODE_PATH "$(dirname "$0")/diagnosticVerticalTest.js" "$TEST_IMAGE"

# Check if the HTML file was created
HTML_FILE="$(dirname "$0")/diagnostics/vertical-image-diagnostic.html"
if [ -f "$HTML_FILE" ]; then
  echo ""
  echo "Diagnostic test completed successfully!"
  echo "To view the results, open the HTML file in a browser:"
  echo "  $HTML_FILE"
  
  # Try to open the HTML file automatically
  if [ "$(uname)" == "Darwin" ]; then
    # macOS
    open "$HTML_FILE"
  elif [ "$(expr substr $(uname -s) 1 5)" == "Linux" ]; then
    # Linux
    if command -v xdg-open > /dev/null; then
      xdg-open "$HTML_FILE"
    else
      echo "Please open the HTML file manually."
    fi
  elif [ "$(expr substr $(uname -s) 1 10)" == "MINGW32_NT" ] || [ "$(expr substr $(uname -s) 1 10)" == "MINGW64_NT" ]; then
    # Windows
    start "$HTML_FILE"
  else
    echo "Please open the HTML file manually."
  fi
else
  echo "Error: Diagnostic HTML file was not created. Check for errors above."
  exit 1
fi
