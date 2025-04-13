# System Tests

This directory contains system-level tests for the Vestige mobile application. These tests validate end-to-end functionality across different features of the app.

## Test Categories

| Category | Description |
|----------|-------------|
| [Stories](./stories/) | Tests for story upload, viewing, and verification functionality |

## Purpose

System tests are intended to:
- Validate complete user workflows
- Test integration between multiple components
- Verify backend API interaction
- Ensure proper data flow through the application

## Running Tests

Each test category has its own README with specific instructions, but generally tests can be run:
- Individually for targeted testing
- As a group within a category
- Using provided shell scripts for convenience

## Test Structure

Each test category follows a similar pattern:
- Individual test files (.js) that test specific functionality
- A test runner that can execute all tests in the category
- Convenience scripts to simplify test execution
- A README with detailed instructions

## Adding New Tests

To add a new test category:
1. Create a new directory for your test category
2. Create individual test files following existing patterns
3. Create a test runner for your category
4. Add documentation in a README within your category folder
5. Update this README to include your new test category

## Test Environment

Tests are designed to run against a local or remote backend API. The API URL and credentials can be configured via environment variables or command-line arguments to the test scripts.

## Prerequisites

- Node.js v14 or higher
- Access to a test environment with valid credentials
- Any specific test assets (e.g., sample images or videos) as specified in category READMEs
