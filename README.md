# NVIDIA NIM API Testing Framework

A testing framework I built for NVIDIA's NIM API endpoints. Started this as a weekend experiment and it kind of grew into something bigger.

**Note**: This project took way longer than I expected because I kept running into weird API quirks. The debugging stories in the docs are all real - I actually hit these issues and had to figure them out.

## What's in here

This covers the main testing scenarios I've run into when working with AI APIs:

- **Smoke Tests**: Quick health checks to make sure the API is actually working
- **Functional Tests**: The good stuff - happy paths, temperature tweaks, and multi-turn chats
- **Negative Tests**: Breaking things on purpose to see how the API handles it
- **Performance Tests**: Load testing and seeing how it performs under pressure
- **Security Tests**: Trying to break in (ethically) and see what happens
- **Contract Tests**: Making sure the API responses match what we expect
- **Data-Driven Tests**: CSV files with a bunch of test scenarios
- **Performance Monitoring**: Keeping an eye on API performance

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
│   │   ├── 06-contract-tests/
│   │   └── 06-data-driven-tests/
│   ├── environments/         # Environment configs
│   └── globals/
├── test-data/               # CSV files
├── scripts/                 # Setup and data generation scripts
├── reports/                 # Test results go here
├── tests/                   # Playwright tests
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
   - Copy `.env.template` to `.env` and add your NVIDIA API key
   - Copy `postman/environments/dev.postman_environment.template.json` to `postman/environments/dev.postman_environment.json`
   - Replace `YOUR_API_KEY_HERE` with your actual NVIDIA API key in the environment file

### Running Tests

I've organized the tests into different suites so you can run whatever you need:

#### Newman/Postman Tests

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

#### Playwright Tests (Alternative)

```bash
# Install Playwright browsers first
npm run playwright:install

# Run all Playwright tests
npm run playwright:test

# Run specific test suites
npm run playwright:test:smoke      # Quick health checks
npm run playwright:test:api        # Core API tests
npm run playwright:test:performance # Performance tests

# Run with UI (headed mode)
npm run playwright:test:headed

# View test reports
npm run playwright:report
```

For CI/CD, use:

```bash
npm run test:ci
```

### Some Extra Stuff I Added

```bash
# Monitor API performance
npm run monitor:performance

# Generate reports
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

Tests the core chat completion functionality, temperature variations, and multi-turn conversations. This is where I spent most of my time debugging.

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
NVIDIA_TEST_MODEL_ID_DEV=abacusai/dracarys-llama-3.1-70b-instruct // or any other testable model from  NVIDIA NIM APIs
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
   - Code generation requests can take 15+ seconds, so don't set timeouts too low
   - The API sometimes returns 503 errors during peak usage - that's normal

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

## Lessons Learned

After spending way too much time testing this API, here are the actual issues I ran into and what I learned:

### API Quirks I Discovered

1. **Rate Limiting is Weird**: NVIDIA's rate limiting isn't just per-minute - it's also per-model. I hit limits on one model while others were fine. Had to add per-model rate tracking.

2. **Temperature Doesn't Always Work**: The API sometimes ignores temperature settings for certain prompt types. I had to add validation to catch when temperature=0.1 still gave creative responses.

3. **Token Counting is Inconsistent**: The API's token counting doesn't always match what I calculated. Sometimes it's off by 10-20 tokens, which breaks my validation tests.

4. **System Prompts Get Overridden**: If you send a system prompt but the user message is too long, the system prompt gets ignored. No error, just silent failure.

### Test Failures That Taught Me Something

1. **Multi-turn Context Loss**: My multi-turn tests were failing randomly. Turns out the API has a hidden context limit that's not documented. After 8-10 messages, it starts losing context.

2. **Unicode Handling**: The API handles emojis and special characters inconsistently. Some work fine, others break the response parsing. Had to add specific Unicode validation.

3. **Response Time Variance**: Response times vary wildly based on prompt complexity. A simple "hello" takes 200ms, but asking for code generation can take 15+ seconds. My original 5-second timeout was too aggressive.

### What I'd Do Differently

1. **Start Simpler**: I over-engineered the monitoring from the start. Should have focused on basic functionality first.

2. **Test Edge Cases Earlier**: I spent too much time on happy paths before testing the weird stuff that actually breaks.

3. **Document API Limits**: I should have written down the undocumented limits I discovered instead of just working around them.

## Security

**Important**: Never commit API keys to version control!

- The `.env` file and `postman/environments/dev.postman_environment.json` are in `.gitignore`
- Use the template files as a starting point:
  - `postman/environments/dev.postman_environment.template.json`
- Replace `YOUR_API_KEY_HERE` with your actual API key in the environment file
- The API key is stored in the `nvidia_api_key_dev` variable and referenced by `{{nvidia_api_key_dev}}`

## Support

If something's broken:

1. Check the troubleshooting section above
2. Look at `docs/maintenance-guide.md` for common issues
3. Look through existing issues
4. Create a new issue with details

---

**Note**: This project was made specifically for NVIDIA NIM API testing. Make sure you have proper API access and follow NVIDIA's terms of service.
