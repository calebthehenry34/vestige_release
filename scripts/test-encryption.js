#!/usr/bin/env node

/**
 * Script to run the encryption tests
 * Usage: npm run test:encryption
 */

// Need to register Babel to handle TypeScript
require('@babel/register')({
  extensions: ['.ts', '.tsx'],
  presets: ['@babel/preset-typescript'],
});

// Import the tests
const { runEncryptionTests } = require('../src/tests/encryption.test.ts');

// Run the tests
console.log('Running AES-256 encryption tests...');
runEncryptionTests()
  .then(success => {
    if (success) {
      console.log('\n✅ All encryption tests passed!');
      process.exit(0);
    } else {
      console.error('\n❌ Some encryption tests failed');
      process.exit(1);
    }
  })
  .catch(error => {
    console.error('\n❌ Error running encryption tests:', error);
    process.exit(1);
  });
