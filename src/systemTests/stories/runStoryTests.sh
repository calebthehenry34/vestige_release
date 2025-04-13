#!/bin/bash
# Story Upload Testing Script
# This script runs the story upload tests with sensible defaults

# Set default values - using admin credentials from createAdmin.js
DEFAULT_API_URL="http://localhost:3000/api"
DEFAULT_EMAIL="admin@vestige.com"
DEFAULT_PASSWORD="test123"

# Parse command line arguments
while [[ $# -gt 0 ]]; do
  key="$1"
  case $key in
    --api)
      API_URL="$2"
      shift 2
      ;;
    --email)
      TEST_EMAIL="$2"
      shift 2
      ;;
    --password)
      TEST_PASSWORD="$2" 
      shift 2
      ;;
    --image-only)
      IMAGE_ONLY="true"
      shift
      ;;
    --video-only)
      VIDEO_ONLY="true"
      shift
      ;;
    --help)
      echo "Usage: ./runStoryTests.sh [options]"
      echo ""
      echo "Options:"
      echo "  --api URL         API URL (default: $DEFAULT_API_URL)"
      echo "  --email EMAIL     Test user email (default: $DEFAULT_EMAIL)"
      echo "  --password PASS   Test user password (default: $DEFAULT_PASSWORD)"
      echo "  --image-only      Run only the image story upload test"
      echo "  --video-only      Run only the video story upload test"
      echo "  --help            Show this help message"
      exit 0
      ;;
    *)
      echo "Unknown option: $1"
      echo "Use --help for usage information"
      exit 1
      ;;
  esac
done

# Set defaults if not provided
API_URL=${API_URL:-$DEFAULT_API_URL}
TEST_EMAIL=${TEST_EMAIL:-$DEFAULT_EMAIL}
TEST_PASSWORD=${TEST_PASSWORD:-$DEFAULT_PASSWORD}

# Export variables
export API_URL
export TEST_EMAIL
export TEST_PASSWORD

echo "Running story upload tests with:"
echo "  API URL: $API_URL"
echo "  Test Email: $TEST_EMAIL"
echo "  Test Password: *****" # Don't print the actual password

# Check if backend is running
echo "Checking if backend API is accessible..."
curl -s "$API_URL/health" > /dev/null
if [ $? -ne 0 ]; then
    echo -e "\033[0;31mWarning: Backend API at $API_URL does not appear to be running or is not accessible.\033[0m"
    echo "Make sure the backend server is running before starting the tests."
    echo "You can start it with: cd backend && npm start"
    
    read -p "Do you want to continue anyway? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
fi

# Navigate to the project root
cd "$(dirname "$0")/../../.." || exit 1

# Determine which test to run
if [ "$IMAGE_ONLY" = "true" ]; then
  echo "Running image story upload test only..."
  node src/systemTests/stories/storyUploadTest.js
  TEST_RESULT=$?
elif [ "$VIDEO_ONLY" = "true" ]; then
  echo "Running video story upload test only..."
  node src/systemTests/stories/videoStoryUploadTest.js
  TEST_RESULT=$?
else
  # Run the full test suite
  echo "Running full story test suite..."
  node src/systemTests/stories/storyTester.js
  TEST_RESULT=$?
fi

# Output final results
if [ $TEST_RESULT -eq 0 ]; then
  echo -e "\033[0;32mAll tests passed! Story uploads are working correctly.\033[0m"
else
  echo -e "\033[0;31mSome tests failed. Check logs above for details.\033[0m"
fi

exit $TEST_RESULT
