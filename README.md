# NVIDIA NIM API Testing Framework

A testing framework I built for NVIDIA's NIM API endpoints. Started this project to experiment with NVIDIA NIM APIs and ended up creating something pretty comprehensive.

## What's in here

This framework covers the main testing scenarios you'd want for an AI API:

- **Smoke Tests**: Basic health checks (does the API even work?)
- **Functional Tests**: Happy path scenarios and core features
- **Negative Tests**: Error handling and edge cases
- **Performance Tests**: Load testing and response time checks
- **Security Tests**: Prompt injection and content filtering
- **Data-Driven Tests**: CSV-based test scenarios

## Project Structure

```
nvidia-nim-api-testing/
├── README.md
├── package.json
├── postman/
│   ├── collections/          # All the test collections
│   │   ├── 01-smoke-tests/
│   │   ├── 02-functional-tests/
│   │   ├── 03-negative-tests/
│   │   ├── 04-performance-tests/
│   │   ├── 05-security-tests/
│   │   └── 06-data-driven-tests/
│   ├── environments/         # Different environment configs
│   └── globals/
├── test-data/               # CSV files and test fixtures
├── scripts/                 # Setup and data generation scripts
├── reports/                 # Test results go here
└── docs/                    # Additional documentation
```

## Getting Started

### Prerequisites

- Node.js 14+ (I used 18, but 14 should work fine)
- npm or yarn
- NVIDIA NIM API key (get one from their platform, NVIDIA Developer account required)

### Setup

1. **Clone and install**

   ```bash
   git clone <repo-url> // REPLACE LATER
   cd nvidia-nim-api-testing
   npm install
   ```

2. **Environment setup**

   ```bash
   npm run setup
   ```

3. **Configure your API keys**
   - Copy `.env.template` to `.env`
   - Add your actual NVIDIA API keys

### Running Tests

I've set up different test suites so you can run what you need:

```bash
# Quick health check
npm run test:smoke

# Core functionality
npm run test:functional

# Error handling
npm run test:negative

# Performance testing
npm run test:performance

# Security checks
npm run test:security

# CSV-driven tests
npm run test:data-driven

# Everything at once
npm run test:all
```

For CI/CD, use:

```bash
npm run test:ci
```

## Test Categories Explained

### Smoke Tests

Basic health checks that run first. If these fail, something's seriously wrong with the API.

### Functional Tests

Tests the core chat completion functionality, temperature variations, and multi-turn conversations. This is where I spent most of my time.

### Negative Tests

Tests error handling - invalid inputs, malformed requests, etc. Important to make sure the API fails gracefully.

### Performance Tests

Load testing and large payload handling. I was curious about how the API performs under stress.

### Security Tests

Prompt injection attempts, malicious content handling, etc...

### Data-Driven Tests

Used a CSV file to run multiple test scenarios. Makes it easy to add new test cases without touching the code.

## Configuration

The `.env` file should look like this:

```env
# API Configuration
NVIDIA_API_KEY_DEV=your_dev_api_key_here
NVIDIA_API_KEY_STAGING=your_staging_api_key_here
NVIDIA_API_KEY_PROD=your_prod_api_key_here

# Test Configuration
DEFAULT_MODEL=meta/llama-4-maverick-17b-128e-instruct
BASE_URL=https://integrate.api.nvidia.com/v1/

# Performance Thresholds
MAX_RESPONSE_TIME=10000
MAX_PAYLOAD_SIZE=50000
MIN_SUCCESS_RATE=95
```

## Test Data

- **CSV Files**: In `test-data/csv/` for data-driven tests
- **JSON Fixtures**: Sample requests and expected responses
- **Fixtures**: Reusable test data

## Reports

Test results are saved in the `reports/` directory:

- HTML reports with detailed results
- JSON reports for programmatic analysis
- JUnit reports for CI/CD integration

## Advanced Usage

### Generate Test Data

```bash
npm run generate-data
```

### Custom Newman Configuration

Check the `config/` directory for Newman-specific settings.

### CI/CD Integration

The framework is set up for CI/CD. Here's a basic GitHub Actions example:

```yaml
- name: Run API Tests
  run: |
    npm install
    npm run test:ci
```

## Troubleshooting

### Common Issues

1. **API Key Errors**

   - Double-check your API keys in the environment files
   - Make sure you have the right permissions

2. **Test Failures**

   - Check the reports directory for detailed logs
   - Verify network connectivity

3. **Performance Issues**
   - Adjust timeout settings in the config files
   - Check your performance thresholds

### Debug Mode

For more detailed logging:

```bash
newman run <collection> -e <environment> --verbose
```

## Documentation

Additional docs are in the `docs/` directory:

- `test-strategy.md`: My testing approach and strategy
- More docs coming as I add them

## Contributing

Feel free to:

1. Fork the repo
2. Create a feature branch
3. Add your tests following the existing patterns
4. Update docs if needed
5. Submit a pull request

## License

MIT License - feel free to use this for your own projects.

## Support

If you run into issues:

1. Check the troubleshooting section above
2. Look through existing issues
3. Create a new issue with details about what's not working

---

**Note**: This framework is specifically for NVIDIA NIM API testing. Make sure you have proper API access and follow NVIDIA's terms of service.
