# Playwright API Tests

This directory contains Playwright-based API tests for the NVIDIA NIM API testing framework.

## Setup

1. **Install Playwright browsers**:

   ```bash
   npm run playwright:install
   ```

2. **Set up environment variables**:
   - Copy `.env.template` to `.env`
   - Add your NVIDIA API keys

## Running Tests

### Run all Playwright tests

```bash
npm run playwright:test
```

### Run specific test suites

```bash
# Smoke tests (quick health checks)
npm run playwright:test:smoke

# API tests (core functionality)
npm run playwright:test:api

# Performance tests
npm run playwright:test:performance

# Functional tests
npm run playwright:test:functional
```

### Run tests with UI

```bash
npm run playwright:test:headed
```

### View test reports

```bash
npm run playwright:report
```

## Test Structure

- `api/` - Core API functionality tests
- `smoke/` - Quick health checks and connectivity tests
- `functional/` - Feature-specific tests
- `performance/` - Load testing and performance validation
- `security/` - Security and vulnerability tests

## Environment Variables

Required environment variables:

- `NVIDIA_API_KEY_DEV` - Your NVIDIA API key
- `BASE_URL` - API base URL (defaults to https://integrate.api.nvidia.com/v1)
- `DEFAULT_MODEL` - Default model to use for tests

## Test Features

The Playwright tests include:

- Real API calls to NVIDIA NIM endpoints
- Response validation and structure checking
- Performance timing measurements
- Error handling and edge case testing
- Concurrent request testing
- Rate limiting validation

## Reports

Test results are saved to:

- `reports/playwright-html/` - HTML test reports
- `reports/playwright-results.json` - JSON results
- `reports/playwright-results.xml` - JUnit XML for CI/CD
