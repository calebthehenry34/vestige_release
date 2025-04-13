# Story Upload Testing

This directory contains test scripts for validating the story upload functionality in the Vestige mobile app.

## Overview

The story feature allows users to upload temporary image or video content that expires after 24 hours. These test scripts verify that:

1. Users can upload image stories
2. Users can upload video stories
3. Stories appear properly in feeds
4. Story viewing and engagement features work correctly

## Test Scripts

| Script | Description |
|--------|-------------|
| `storyUploadTest.js` | Tests image story uploads and feed verification |
| `videoStoryUploadTest.js` | Tests video story uploads and feed verification |
| `storyTester.js` | Main test runner that executes all story tests and provides a summary |

## Requirements

To run these tests, you'll need:

1. A Node.js environment (v14+ recommended)
2. A test user account in the Vestige system
3. Sample image/video files for testing uploads (optional - tests can run in validation-only mode)
4. API access to a running Vestige backend

## Running the Tests

### Quick Start

To run all tests:

```bash
# Navigate to project root
cd vestige-mobile

# Run the test suite with default settings
node src/tests/storyTester.js
```

### Configuring Test Settings

You can customize the test execution using environment variables:

```bash
# Specify backend API URL
API_URL=https://api.vestige-dev.example.com/api \
# Specify test account credentials
TEST_EMAIL=test@example.com \
TEST_PASSWORD=securepassword \
# Run the tests
node src/tests/storyTester.js
```

### Running Individual Tests

You can also run individual test scripts directly:

```bash
# Test just image story uploads
node src/tests/storyUploadTest.js

# Test just video story uploads
node src/tests/videoStoryUploadTest.js
```

## Test Assets

The tests look for these files:

- `assets/icon.png` - Sample image for image story testing
- `assets/test-video.mp4` - Sample video for video story testing

If the image file is missing and you have the `canvas` package installed, the test will attempt to generate a test image automatically. Video files must be provided manually.

## Interpreting Results

The tests provide color-coded output to clearly indicate:

- 🟢 Success: Indicates a test or operation passed
- 🟡 Warning: An operation completed but with potential issues
- 🔴 Error: A test or operation failed

At the end of the test suite, you'll see a summary showing which tests passed and which failed.

## Troubleshooting

Common issues and solutions:

### Authentication Failures

If tests fail with 401 errors:
- Ensure TEST_EMAIL and TEST_PASSWORD are correct
- Check that the test account exists and is active
- Verify that the account has permission to create stories

### Upload Failures

If stories fail to upload:
- Check that the API_URL is correct and the server is running
- Verify that test media files exist and are valid
- Check for file size limitations (especially for videos)
- For video uploads, ensure the backend has ffmpeg installed for video processing

### Stories Not Appearing in Feed

If stories upload but don't appear in the feed:
- Increase the wait time between upload and verification (default is 2-5 seconds)
- Check server logs for processing errors
- Verify that the backend properly links stories to users

## Extending the Tests

To add more test scenarios:

1. Create a new test script following the pattern of existing tests
2. Add the new test to the TEST_SCRIPTS array in `storyTester.js`
3. Run the updated test suite

## Server Requirements

For these tests to pass successfully, the backend server must:

- Support the `/stories` endpoint for POST requests 
- Accept multipart/form-data with a "media" field containing the image/video
- Accept a "metadata" field with JSON-encoded story options
- Return a 201 status with the created story data on success
- Support the `/stories/feed` endpoint to retrieve stories
- Support the `/stories/user/:userId` endpoint to retrieve a user's stories
