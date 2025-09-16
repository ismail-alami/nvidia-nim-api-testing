# Maintenance Guide

This project was going on for around 5-6 weeks so it seemed like a good idea to write a maintenance guide at some point. This guide should provide maintenance procedures comprehensively for the NVIDIA NIM API Testing Framework. It covers routine maintenance, troubleshooting, updates, and best practices for keeping the framework running smoothly in production environments.

## Quick Maintenance Tasks

### Daily

- Check test results in `reports/html/` directory
- Review any failing tests and investigate issues

### Weekly

- Run full test suite: `npm run test:all`
- Update test data if needed: `npm run generate-data`
- Clean up old reports: `npm run cleanup`

### Monthly

- Review and update test scenarios in CSV files
- Check performance trends in reports
- Update API keys if they expire

## Common Issues & Fixes

### Tests Failing with 401 Errors

- Check your API key in `.env` file
- Verify the key is still valid on NVIDIA platform

### Tests Timing Out

- API might be slow, increase timeouts in test files
- Check if you're hitting rate limits

### CSV Data Issues

- Make sure CSV files use commas, not semicolons
- Quote fields that contain commas
- Check for empty rows

### Playwright Tests Not Running

- Install browsers: `npm run playwright:install`
- Check environment variables are set

## File Locations

- **Test Collections**: `postman/collections/`
- **Test Data**: `test-data/csv/`
- **Reports**: `reports/html/`
- **Scripts**: `scripts/`
- **Environment**: `.env`

## Useful Commands

```bash
# Run all tests
npm run test:all

# Run specific test category
npm run test:smoke
npm run test:functional
npm run test:performance

# Generate new test data
npm run generate-data

# Clean up old files
npm run cleanup

# Check environment setup
npm run validate:environment
```

That's it. Keep it simple and focused on what actually exists in the project.
