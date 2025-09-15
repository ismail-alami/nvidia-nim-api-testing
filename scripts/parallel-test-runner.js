#!/usr/bin/env node

/**
 * Parallel Test Execution System
 * Runs multiple test collections in parallel with proper resource management and environment validation
 */

const { spawn } = require("child_process");
const fs = require("fs");
const path = require("path");

console.log("Starting Parallel Test Execution System...\n");

class ParallelTestRunner {
  constructor() {
    this.maxConcurrency = 4; // Maximum parallel test executions
    this.testQueue = [];
    this.runningTests = new Map();
    this.results = [];
    this.startTime = Date.now();
    this.environmentValidated = false;
  }

  /**
   * Validate test environment before running tests
   */
  async validateEnvironment() {
    console.log("🔍 Validating test environment...");

    const validationResults = {
      timestamp: new Date().toISOString(),
      checks: [],
    };

    // Check Node.js version
    const nodeVersion = process.version;
    const majorVersion = parseInt(nodeVersion.slice(1).split(".")[0]);

    if (majorVersion >= 14) {
      validationResults.checks.push({
        check: "node_version",
        status: "pass",
        message: `Node.js version ${nodeVersion} is supported`,
      });
    } else {
      validationResults.checks.push({
        check: "node_version",
        status: "fail",
        message: `Node.js version ${nodeVersion} is not supported. Minimum version: 14.x`,
      });
    }

    // Check Newman installation
    try {
      const { execSync } = require("child_process");
      execSync("newman --version", { stdio: "pipe" });
      validationResults.checks.push({
        check: "newman_installation",
        status: "pass",
        message: "Newman is installed and available",
      });
    } catch (error) {
      validationResults.checks.push({
        check: "newman_installation",
        status: "fail",
        message: "Newman is not installed or not available in PATH",
      });
    }

    // Check environment files
    const envFiles = [
      "postman/environments/dev.postman_environment.json",
      "postman/environments/staging.postman_environment.json",
      "postman/environments/prod.postman_environment.json",
    ];

    envFiles.forEach((envFile) => {
      if (fs.existsSync(envFile)) {
        try {
          const envData = JSON.parse(fs.readFileSync(envFile, "utf8"));
          if (envData.values && envData.values.length > 0) {
            validationResults.checks.push({
              check: `env_file_${path.basename(envFile)}`,
              status: "pass",
              message: `Environment file ${envFile} is valid`,
            });
          } else {
            validationResults.checks.push({
              check: `env_file_${path.basename(envFile)}`,
              status: "fail",
              message: `Environment file ${envFile} has no values`,
            });
          }
        } catch (error) {
          validationResults.checks.push({
            check: `env_file_${path.basename(envFile)}`,
            status: "fail",
            message: `Environment file ${envFile} is invalid JSON: ${error.message}`,
          });
        }
      } else {
        validationResults.checks.push({
          check: `env_file_${path.basename(envFile)}`,
          status: "fail",
          message: `Environment file ${envFile} does not exist`,
        });
      }
    });

    // Check collection files
    const collectionsDir = "postman/collections";
    if (fs.existsSync(collectionsDir)) {
      const collections = this.findCollectionFiles(collectionsDir);
      if (collections.length > 0) {
        validationResults.checks.push({
          check: "collection_files",
          status: "pass",
          message: `Found ${collections.length} collection files`,
        });
      } else {
        validationResults.checks.push({
          check: "collection_files",
          status: "fail",
          message: "No collection files found",
        });
      }
    } else {
      validationResults.checks.push({
        check: "collection_files",
        status: "fail",
        message: "Collections directory does not exist",
      });
    }

    // Check reports directory
    const reportsDir = "reports";
    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
      validationResults.checks.push({
        check: "reports_directory",
        status: "pass",
        message: "Created reports directory",
      });
    } else {
      validationResults.checks.push({
        check: "reports_directory",
        status: "pass",
        message: "Reports directory exists",
      });
    }

    // Save validation results
    const validationFile = path.join("reports", "environment-validation.json");
    fs.writeFileSync(
      validationFile,
      JSON.stringify(validationResults, null, 2)
    );

    // Check if validation passed
    const failedChecks = validationResults.checks.filter(
      (check) => check.status === "fail"
    );

    if (failedChecks.length > 0) {
      console.log("❌ Environment validation failed:");
      failedChecks.forEach((check) => {
        console.log(`  - ${check.check}: ${check.message}`);
      });
      return false;
    } else {
      console.log("✅ Environment validation passed");
      this.environmentValidated = true;
      return true;
    }
  }

  /**
   * Find all collection files recursively
   */
  findCollectionFiles(dir) {
    const collections = [];

    const scanDirectory = (currentDir) => {
      const items = fs.readdirSync(currentDir);

      items.forEach((item) => {
        const itemPath = path.join(currentDir, item);
        const stat = fs.statSync(itemPath);

        if (stat.isDirectory()) {
          scanDirectory(itemPath);
        } else if (item.endsWith(".postman_collection.json")) {
          collections.push(itemPath);
        }
      });
    };

    scanDirectory(dir);
    return collections;
  }

  /**
   * Prepare test queue with all available collections
   */
  prepareTestQueue() {
    console.log("📋 Preparing test queue...");

    const collectionsDir = "postman/collections";
    const collections = this.findCollectionFiles(collectionsDir);

    const testSuites = [
      {
        name: "smoke-tests",
        collections: collections.filter((c) => c.includes("smoke-tests")),
        environment: "dev",
        priority: 1,
      },
      {
        name: "functional-tests",
        collections: collections.filter((c) => c.includes("functional-tests")),
        environment: "dev",
        priority: 2,
      },
      {
        name: "negative-tests",
        collections: collections.filter((c) => c.includes("negative-tests")),
        environment: "dev",
        priority: 3,
      },
      {
        name: "performance-tests",
        collections: collections.filter((c) => c.includes("performance-tests")),
        environment: "dev",
        priority: 4,
      },
      {
        name: "security-tests",
        collections: collections.filter((c) => c.includes("security-tests")),
        environment: "dev",
        priority: 5,
      },
      {
        name: "contract-tests",
        collections: collections.filter((c) => c.includes("contract-tests")),
        environment: "dev",
        priority: 6,
      },
      {
        name: "data-driven-tests",
        collections: collections.filter((c) => c.includes("data-driven-tests")),
        environment: "dev",
        priority: 7,
      },
    ];

    testSuites.forEach((suite) => {
      if (suite.collections.length > 0) {
        suite.collections.forEach((collection) => {
          this.testQueue.push({
            id: `${suite.name}-${path.basename(collection)}`,
            name: suite.name,
            collection: collection,
            environment: `postman/environments/${suite.environment}.postman_environment.json`,
            priority: suite.priority,
            status: "pending",
          });
        });
      }
    });

    // Sort by priority
    this.testQueue.sort((a, b) => a.priority - b.priority);

    console.log(`📊 Prepared ${this.testQueue.length} test collections`);
    this.testQueue.forEach((test) => {
      console.log(`  - ${test.id} (priority: ${test.priority})`);
    });
  }

  /**
   * Run a single test collection
   */
  async runTest(test) {
    return new Promise((resolve, reject) => {
      console.log(`🚀 Starting test: ${test.id}`);

      const startTime = Date.now();
      const reportFile = `reports/html/${test.id}-${Date.now()}.html`;
      const jsonReportFile = `reports/json/${test.id}-${Date.now()}.json`;

      // Ensure report directories exist
      const reportDir = path.dirname(reportFile);
      const jsonReportDir = path.dirname(jsonReportFile);

      if (!fs.existsSync(reportDir)) {
        fs.mkdirSync(reportDir, { recursive: true });
      }
      if (!fs.existsSync(jsonReportDir)) {
        fs.mkdirSync(jsonReportDir, { recursive: true });
      }

      const newmanArgs = [
        "run",
        test.collection,
        "-e",
        test.environment,
        "--reporters",
        "cli,html,json",
        "--reporter-html-export",
        reportFile,
        "--reporter-json-export",
        jsonReportFile,
        "--timeout-request",
        "30000",
        "--timeout-script",
        "30000",
      ];

      const newmanProcess = spawn("newman", newmanArgs, {
        stdio: ["pipe", "pipe", "pipe"],
        cwd: process.cwd(),
      });

      let stdout = "";
      let stderr = "";

      newmanProcess.stdout.on("data", (data) => {
        stdout += data.toString();
      });

      newmanProcess.stderr.on("data", (data) => {
        stderr += data.toString();
      });

      newmanProcess.on("close", (code) => {
        const endTime = Date.now();
        const duration = endTime - startTime;

        const result = {
          id: test.id,
          name: test.name,
          collection: test.collection,
          environment: test.environment,
          status: code === 0 ? "passed" : "failed",
          exitCode: code,
          duration: duration,
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
          reportFile: reportFile,
          jsonReportFile: jsonReportFile,
          stdout: stdout,
          stderr: stderr,
        };

        if (code === 0) {
          console.log(`✅ Test completed: ${test.id} (${duration}ms)`);
        } else {
          console.log(`❌ Test failed: ${test.id} (${duration}ms)`);
        }

        resolve(result);
      });

      newmanProcess.on("error", (error) => {
        const endTime = Date.now();
        const duration = endTime - startTime;

        const result = {
          id: test.id,
          name: test.name,
          collection: test.collection,
          environment: test.environment,
          status: "error",
          exitCode: -1,
          duration: duration,
          startTime: new Date(startTime).toISOString(),
          endTime: new Date(endTime).toISOString(),
          error: error.message,
          stdout: stdout,
          stderr: stderr,
        };

        console.log(`💥 Test error: ${test.id} - ${error.message}`);
        resolve(result);
      });

      // Store running test
      this.runningTests.set(test.id, {
        process: newmanProcess,
        startTime: startTime,
      });
    });
  }

  /**
   * Process the test queue with concurrency control
   */
  async processTestQueue() {
    console.log(
      `🔄 Processing test queue with max concurrency: ${this.maxConcurrency}`
    );

    while (this.testQueue.length > 0 || this.runningTests.size > 0) {
      // Start new tests if we have capacity
      while (
        this.runningTests.size < this.maxConcurrency &&
        this.testQueue.length > 0
      ) {
        const test = this.testQueue.shift();
        test.status = "running";

        this.runTest(test).then((result) => {
          this.results.push(result);
          this.runningTests.delete(test.id);
        });
      }

      // Wait a bit before checking again
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    console.log("📊 All tests completed");
  }

  /**
   * Generate comprehensive test report
   */
  generateReport() {
    console.log("📋 Generating comprehensive test report...");

    const endTime = Date.now();
    const totalDuration = endTime - this.startTime;

    const passedTests = this.results.filter((r) => r.status === "passed");
    const failedTests = this.results.filter((r) => r.status === "failed");
    const errorTests = this.results.filter((r) => r.status === "error");

    const report = {
      summary: {
        timestamp: new Date().toISOString(),
        totalTests: this.results.length,
        passedTests: passedTests.length,
        failedTests: failedTests.length,
        errorTests: errorTests.length,
        successRate: ((passedTests.length / this.results.length) * 100).toFixed(
          2
        ),
        totalDuration: totalDuration,
        averageDuration: (
          this.results.reduce((sum, r) => sum + r.duration, 0) /
          this.results.length
        ).toFixed(2),
      },
      testSuites: this.groupResultsBySuite(),
      results: this.results,
      environment: {
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
        maxConcurrency: this.maxConcurrency,
      },
    };

    // Save detailed report
    const reportFile = path.join(
      "reports",
      `parallel-test-report-${new Date().toISOString().split("T")[0]}.json`
    );
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

    // Generate HTML report
    this.generateHTMLReport(report);

    // Print summary
    console.log("\n📊 Test Execution Summary:");
    console.log(`  Total Tests: ${report.summary.totalTests}`);
    console.log(`  Passed: ${report.summary.passedTests}`);
    console.log(`  Failed: ${report.summary.failedTests}`);
    console.log(`  Errors: ${report.summary.errorTests}`);
    console.log(`  Success Rate: ${report.summary.successRate}%`);
    console.log(`  Total Duration: ${(totalDuration / 1000).toFixed(2)}s`);
    console.log(`  Average Duration: ${report.summary.averageDuration}ms`);

    if (failedTests.length > 0) {
      console.log("\n❌ Failed Tests:");
      failedTests.forEach((test) => {
        console.log(`  - ${test.id}: ${test.stderr || "Unknown error"}`);
      });
    }

    if (errorTests.length > 0) {
      console.log("\n💥 Error Tests:");
      errorTests.forEach((test) => {
        console.log(`  - ${test.id}: ${test.error || "Unknown error"}`);
      });
    }

    console.log(`\n📄 Detailed report saved to: ${reportFile}`);

    return report;
  }

  /**
   * Group results by test suite
   */
  groupResultsBySuite() {
    const suites = {};

    this.results.forEach((result) => {
      if (!suites[result.name]) {
        suites[result.name] = {
          name: result.name,
          total: 0,
          passed: 0,
          failed: 0,
          errors: 0,
          duration: 0,
          tests: [],
        };
      }

      suites[result.name].total++;
      suites[result.name][result.status]++;
      suites[result.name].duration += result.duration;
      suites[result.name].tests.push(result);
    });

    return suites;
  }

  /**
   * Generate HTML report
   */
  generateHTMLReport(report) {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Parallel Test Execution Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        .summary { background: #f5f5f5; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .suite { margin-bottom: 20px; border: 1px solid #ddd; border-radius: 5px; }
        .suite-header { background: #e9e9e9; padding: 10px; font-weight: bold; }
        .suite-content { padding: 10px; }
        .test { margin-bottom: 10px; padding: 10px; border-left: 4px solid #ccc; }
        .test.passed { border-left-color: #4CAF50; }
        .test.failed { border-left-color: #f44336; }
        .test.error { border-left-color: #ff9800; }
        .status { font-weight: bold; }
        .passed { color: #4CAF50; }
        .failed { color: #f44336; }
        .error { color: #ff9800; }
    </style>
</head>
<body>
    <h1>Parallel Test Execution Report</h1>
    
    <div class="summary">
        <h2>Summary</h2>
        <p><strong>Total Tests:</strong> ${report.summary.totalTests}</p>
        <p><strong>Passed:</strong> <span class="passed">${
          report.summary.passedTests
        }</span></p>
        <p><strong>Failed:</strong> <span class="failed">${
          report.summary.failedTests
        }</span></p>
        <p><strong>Errors:</strong> <span class="error">${
          report.summary.errorTests
        }</span></p>
        <p><strong>Success Rate:</strong> ${report.summary.successRate}%</p>
        <p><strong>Total Duration:</strong> ${(
          report.summary.totalDuration / 1000
        ).toFixed(2)}s</p>
        <p><strong>Average Duration:</strong> ${
          report.summary.averageDuration
        }ms</p>
    </div>

    <h2>Test Suites</h2>
    ${Object.values(report.testSuites)
      .map(
        (suite) => `
        <div class="suite">
            <div class="suite-header">
                ${suite.name} (${suite.passed}/${suite.total} passed)
            </div>
            <div class="suite-content">
                ${suite.tests
                  .map(
                    (test) => `
                    <div class="test ${test.status}">
                        <div class="status ${
                          test.status
                        }">${test.status.toUpperCase()}</div>
                        <div><strong>ID:</strong> ${test.id}</div>
                        <div><strong>Duration:</strong> ${test.duration}ms</div>
                        ${
                          test.error
                            ? `<div><strong>Error:</strong> ${test.error}</div>`
                            : ""
                        }
                        ${
                          test.stderr
                            ? `<div><strong>Stderr:</strong> ${test.stderr}</div>`
                            : ""
                        }
                    </div>
                `
                  )
                  .join("")}
            </div>
        </div>
    `
      )
      .join("")}
</body>
</html>`;

    const htmlReportFile = path.join(
      "reports",
      `parallel-test-report-${new Date().toISOString().split("T")[0]}.html`
    );
    fs.writeFileSync(htmlReportFile, htmlContent);

    console.log(`📄 HTML report saved to: ${htmlReportFile}`);
  }

  /**
   * Run the complete parallel test execution
   */
  async run() {
    try {
      // Validate environment
      const envValid = await this.validateEnvironment();
      if (!envValid) {
        console.log(
          "❌ Environment validation failed. Aborting test execution."
        );
        process.exit(1);
      }

      // Prepare test queue
      this.prepareTestQueue();

      if (this.testQueue.length === 0) {
        console.log("❌ No test collections found. Aborting test execution.");
        process.exit(1);
      }

      // Process test queue
      await this.processTestQueue();

      // Generate report
      const report = this.generateReport();

      // Exit with appropriate code
      if (report.summary.failedTests > 0 || report.summary.errorTests > 0) {
        process.exit(1);
      } else {
        process.exit(0);
      }
    } catch (error) {
      console.error("❌ Error in parallel test execution:", error.message);
      process.exit(1);
    }
  }
}

// Run the parallel test runner
if (require.main === module) {
  const runner = new ParallelTestRunner();
  runner.run();
}

module.exports = ParallelTestRunner;
