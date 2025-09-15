# NVIDIA NIM API Testing Framework

A testing framework I built for NVIDIA's NIM API endpoints. Started this project to experiment with NVIDIA NIM APIs and ended up creating something pretty comprehensive.

## What's in here

This framework covers the main testing scenarios I've run into when working with AI APIs:

- **Smoke Tests**: Quick health checks to make sure the API is actually working
- **Functional Tests**: The good stuff - happy paths, temperature tweaks, and multi-turn chats
- **Negative Tests**: Breaking things on purpose to see how the API handles it
- **Performance Tests**: Load testing and seeing how it performs under pressure
- **Security Tests**: Trying to break in (ethically) and test content filtering
- **Contract Tests**: Making sure the API responses match what we expect
- **Data-Driven Tests**: CSV files with tons of test scenarios
- **Production Monitoring**: Keeping an eye on things when they're live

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

### What you need

- Node.js 14+ (I'm using 18, but 14 should work fine)
- npm or yarn
- NVIDIA NIM API key (get one from their platform, you will need an NVIDIA Developer account)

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

I've organized the tests into different suites so you can run whatever you need:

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

# Contract testing
npm run test:contract

# CSV-driven tests
npm run test:data-driven

# Run everything in parallel (faster)
npm run test:parallel

# Run the whole suite
npm run test:all
```

For CI/CD, use:

```bash
npm run test:ci
```

### Added some Extra Features

```bash
# Keep an eye on performance
npm run monitor:performance

# Monitor production (if you're brave enough)
npm run monitor:production

# Generate fancy reports
npm run report:generate

# Manage test data
npm run manage-data

# Check if everything is set up right
npm run validate:environment
```

## Test Categories Explained

### Smoke Tests

Quick health checks that run first. If these fail, something's seriously wrong with the API.

### Functional Tests

Tests the core chat completion functionality, temperature variations, and multi-turn conversations. This is where I spent most of my time.

### Negative Tests

Tests error handling - invalid inputs, malformed requests, etc. Important to make sure the API fails gracefully.

### Performance Tests

Load testing and throwing big payloads at it. Was curious how it handles stress.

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

   - Check your API keys in the environment files
   - Make sure you have the right permissions

2. **Test Failures**

   - Check the reports directory for logs
   - Make sure you're connected to the internet

3. **Performance Issues**
   - Adjust timeout settings in the config files
   - Maybe the API is just having a bad day
   - I've noticed response times can vary quite a bit depending on the prompt complexity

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

If you want to add something:

1. Fork the repo
2. Create a feature branch
3. Add your tests (following the existing patterns)
4. Update docs if needed
5. Send a pull request

## License

MIT License - feel free to use this for your own projects.

## Support

If something's broken:

1. Check the troubleshooting section above
2. Look through existing issues
3. Create a new issue with details

---

**Note**: This is specifically for NVIDIA NIM API testing. Make sure you have proper API access and follow NVIDIA's terms of service.
