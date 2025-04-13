#!/bin/bash
# Story Upload Testing Script
# This script runs the story upload tests with sensible defaults

# Set default values
DEFAULT_API_URL="http://localhost:3000/api"
DEFAULT_EMAIL="test@vestige.app"
DEFAULT_PASSWORD="password123"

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
    --help)
      echo "Usage: ./runStoryTests.sh [options]"
      echo ""
      echo "Options:"
      echo "  --api URL         API URL (default: $DEFAULT_API_URL)"
      echo "  --email EMAIL     Test user email (default: $DEFAULT_EMAIL)"
      echo "  --password PASS   Test user password (default: $DEFAULT_PASSWORD)"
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

# Navigate to the project root
cd "$(dirname "$0")/../.." || exit 1

# Run the tests
echo "Starting test suite..."
node src/tests/storyTester.js

# Get test result
TEST_RESULT=$?

# Output final results
if [ $TEST_RESULT -eq 0 ]; then
  echo -e "\033[0;32mAll tests passed! Story uploads are working correctly.\033[0m"
else
  echo -e "\033[0;31mSome tests failed. Check logs above for details.\033[0m"
fi

exit $TEST_RESULT
