#!/usr/bin/env node

/**
 * Setup script for NVIDIA NIM API Testing Framework
 * Just a simple script to get the environment ready for testing
 */

const fs = require("fs");
const path = require("path");

console.log("Setting up the testing framework...\n");

// Check if Node.js version is compatible
const nodeVersion = process.version;
const majorVersion = parseInt(nodeVersion.slice(1).split(".")[0]);

if (majorVersion < 14) {
  console.error(
    "Node.js version 14 or higher is required. Current version:",
    nodeVersion
  );
  process.exit(1);
}

console.log("Node.js version looks good:", nodeVersion);

// Create necessary directories
const directories = ["reports/html", "reports/json", "reports/junit"];

directories.forEach((dir) => {
  const dirPath = path.join(__dirname, "..", dir);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
    console.log(`Created directory: ${dir}`);
  }
});

// Check if Newman is installed
try {
  require("newman");
  console.log("Newman is installed");
} catch (error) {
  console.log("Newman not found. Install it with:");
  console.log("npm install newman newman-reporter-html");
}

// Create environment template
const envTemplate = `# NVIDIA NIM API Testing Environment Variables
# Copy this file to .env and fill in your actual values

# API Configuration
NVIDIA_API_KEY_DEV=your_dev_api_key_here

# Test Configuration
NVIDIA_TEST_MODEL_ID_DEV=abacusai/dracarys-llama-3.1-70b-instruct
BASE_URL=https://integrate.api.nvidia.com/v1/

# Performance Thresholds
MAX_RESPONSE_TIME=10000
MAX_PAYLOAD_SIZE=50000
MIN_SUCCESS_RATE=95
`;

const envPath = path.join(__dirname, "..", ".env.template");
if (!fs.existsSync(envPath)) {
  fs.writeFileSync(envPath, envTemplate);
  console.log("Created .env.template file");
}

// Create Postman environment from template
const envTemplatePath = path.join(
  __dirname,
  "..",
  "postman",
  "environments",
  "dev.postman_environment.template.json"
);
const envPath = path.join(
  __dirname,
  "..",
  "postman",
  "environments",
  "dev.postman_environment.json"
);

if (!fs.existsSync(envPath)) {
  if (fs.existsSync(envTemplatePath)) {
    fs.copyFileSync(envTemplatePath, envPath);
    console.log("Created Postman environment file from template");
  }
}

console.log("\nSetup done!");
console.log("\nNext steps:");
console.log("1. Copy .env.template to .env and add your API keys");
console.log(
  "2. Update postman/environments/dev.postman_environment.json with your API key"
);
console.log("3. Run: npm install");
console.log("4. Run: npm run test:smoke");
console.log("\nCheck README.md for more info");
