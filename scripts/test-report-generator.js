#!/usr/bin/env node

/*
 * Comprehensive Test Report Generator with Trend Analysis
 * Generates detailed reports with performance trends, failure analysis, and actionable insights
 */

const fs = require("fs");
const path = require("path");

console.log("Starting Test Report Generator...\n");

class TestReportGenerator {
  constructor() {
    this.reportsDir = path.join(__dirname, "..", "reports");
    this.jsonReportsDir = path.join(this.reportsDir, "json");
    this.htmlReportsDir = path.join(this.reportsDir, "html");
    this.trendsDir = path.join(this.reportsDir, "trends");
    this.analytics = {
      performance: [],
      failures: [],
      trends: {},
      insights: [],
    };
  }

  /**
   * Initialize report directories
   */
  initializeDirectories() {
    const directories = [
      this.reportsDir,
      this.jsonReportsDir,
      this.htmlReportsDir,
      this.trendsDir,
      path.join(this.trendsDir, "performance"),
      path.join(this.trendsDir, "reliability"),
      path.join(this.trendsDir, "coverage"),
    ];

    directories.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
      }
    });
  }

  /**
   * Load and process all available reports
   */
  loadReports() {
    console.log("📊 Loading test reports...");

    if (!fs.existsSync(this.jsonReportsDir)) {
      console.log("No JSON reports directory found");
      return;
    }

    const reportFiles = fs
      .readdirSync(this.jsonReportsDir)
      .filter((file) => file.endsWith(".json"))
      .sort()
      .slice(-50); // Last 50 reports

    console.log(`Found ${reportFiles.length} report files`);

    reportFiles.forEach((file) => {
      try {
        const reportPath = path.join(this.jsonReportsDir, file);
        const reportData = JSON.parse(fs.readFileSync(reportPath, "utf8"));

        this.processReport(reportData, file);
      } catch (error) {
        console.error(`Error loading report ${file}:`, error.message);
      }
    });
  }

  /**
   * Process individual report data
   */
  processReport(reportData, filename) {
    if (!reportData.run || !reportData.run.executions) {
      return;
    }

    const timestamp = new Date(reportData.run.timings.started);
    const executions = reportData.run.executions;

    // Process performance data
    executions.forEach((execution) => {
      if (execution.response && execution.response.responseTime) {
        this.analytics.performance.push({
          timestamp: timestamp,
          testName: execution.item.name,
          responseTime: execution.response.responseTime,
          statusCode: execution.response.code,
          success:
            execution.response.code >= 200 && execution.response.code < 400,
          reportFile: filename,
        });
      }
    });

    // Process failure data
    const failures = executions.filter(
      (exec) =>
        exec.response &&
        (exec.response.code >= 400 ||
          exec.assertions.some((assert) => !assert.assertion))
    );

    failures.forEach((failure) => {
      this.analytics.failures.push({
        timestamp: timestamp,
        testName: failure.item.name,
        statusCode: failure.response ? failure.response.code : null,
        error: failure.response
          ? failure.response.status
          : "Test assertion failed",
        failedAssertions: failure.assertions.filter(
          (assert) => !assert.assertion
        ),
        reportFile: filename,
      });
    });

    console.log(`Processed ${executions.length} executions from ${filename}`);
  }

  /**
   * Calculate performance trends
   */
  calculatePerformanceTrends() {
    console.log("📈 Calculating performance trends...");

    if (this.analytics.performance.length === 0) {
      console.log("No performance data available");
      return;
    }

    // Group by test name
    const testGroups = {};
    this.analytics.performance.forEach((metric) => {
      if (!testGroups[metric.testName]) {
        testGroups[metric.testName] = [];
      }
      testGroups[metric.testName].push(metric);
    });

    // Calculate trends for each test
    Object.keys(testGroups).forEach((testName) => {
      const metrics = testGroups[testName].sort(
        (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
      );

      if (metrics.length < 2) return;

      const responseTimes = metrics.map((m) => m.responseTime);
      const successRates = metrics.map((m) => (m.success ? 1 : 0));

      // Calculate trend direction
      const responseTimeTrend = this.calculateTrend(responseTimes);
      const successRateTrend = this.calculateTrend(successRates);

      // Calculate statistics
      const avgResponseTime =
        responseTimes.reduce((sum, time) => sum + time, 0) /
        responseTimes.length;
      const p95ResponseTime = responseTimes.sort((a, b) => a - b)[
        Math.floor(responseTimes.length * 0.95)
      ];
      const successRate =
        (successRates.reduce((sum, rate) => sum + rate, 0) /
          successRates.length) *
        100;

      this.analytics.trends[testName] = {
        testName: testName,
        dataPoints: metrics.length,
        avgResponseTime: parseFloat(avgResponseTime.toFixed(2)),
        p95ResponseTime: parseFloat(p95ResponseTime.toFixed(2)),
        successRate: parseFloat(successRate.toFixed(2)),
        responseTimeTrend: responseTimeTrend,
        successRateTrend: successRateTrend,
        trend: this.determineOverallTrend(responseTimeTrend, successRateTrend),
        lastUpdated: new Date().toISOString(),
      };
    });

    console.log(
      `Calculated trends for ${Object.keys(this.analytics.trends).length} tests`
    );
  }

  /**
   * Calculate trend direction using linear regression
   */
  calculateTrend(values) {
    if (values.length < 2) return "stable";

    const n = values.length;
    const x = Array.from({ length: n }, (_, i) => i);
    const y = values;

    // Calculate slope
    const sumX = x.reduce((sum, val) => sum + val, 0);
    const sumY = y.reduce((sum, val) => sum + val, 0);
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);

    // Determine trend direction
    if (Math.abs(slope) < 0.1) return "stable";
    return slope > 0 ? "increasing" : "decreasing";
  }

  /**
   * Determine overall trend based on performance and reliability
   */
  determineOverallTrend(responseTimeTrend, successRateTrend) {
    if (
      responseTimeTrend === "increasing" &&
      successRateTrend === "decreasing"
    ) {
      return "degrading";
    } else if (
      responseTimeTrend === "decreasing" &&
      successRateTrend === "increasing"
    ) {
      return "improving";
    } else if (
      responseTimeTrend === "stable" &&
      successRateTrend === "stable"
    ) {
      return "stable";
    } else {
      return "mixed";
    }
  }

  /**
   * Generate insights and recommendations
   */
  generateInsights() {
    console.log("💡 Generating insights and recommendations...");

    this.analytics.insights = [];

    // Performance insights
    const slowTests = Object.values(this.analytics.trends)
      .filter((trend) => trend.avgResponseTime > 5000)
      .sort((a, b) => b.avgResponseTime - a.avgResponseTime);

    if (slowTests.length > 0) {
      this.analytics.insights.push({
        type: "performance",
        severity: "warning",
        title: "Slow Test Performance",
        description: `${slowTests.length} tests have average response times over 5 seconds`,
        tests: slowTests.slice(0, 5).map((t) => t.testName),
        recommendation:
          "Consider optimizing these tests or increasing timeout values",
      });
    }

    // Reliability insights
    const unreliableTests = Object.values(this.analytics.trends)
      .filter((trend) => trend.successRate < 95)
      .sort((a, b) => a.successRate - b.successRate);

    if (unreliableTests.length > 0) {
      this.analytics.insights.push({
        type: "reliability",
        severity: "critical",
        title: "Unreliable Tests",
        description: `${unreliableTests.length} tests have success rates below 95%`,
        tests: unreliableTests.slice(0, 5).map((t) => t.testName),
        recommendation:
          "Investigate and fix failing tests to improve reliability",
      });
    }

    // Trend insights
    const degradingTests = Object.values(this.analytics.trends).filter(
      (trend) => trend.trend === "degrading"
    );

    if (degradingTests.length > 0) {
      this.analytics.insights.push({
        type: "trend",
        severity: "warning",
        title: "Performance Degradation",
        description: `${degradingTests.length} tests show performance degradation over time`,
        tests: degradingTests.slice(0, 5).map((t) => t.testName),
        recommendation:
          "Monitor these tests closely and investigate root causes",
      });
    }

    // Coverage insights
    const totalTests = Object.keys(this.analytics.trends).length;
    const wellPerformingTests = Object.values(this.analytics.trends).filter(
      (trend) => trend.successRate >= 95 && trend.avgResponseTime < 3000
    );

    if (wellPerformingTests.length / totalTests < 0.8) {
      this.analytics.insights.push({
        type: "coverage",
        severity: "info",
        title: "Test Quality Improvement Needed",
        description: `Only ${(
          (wellPerformingTests.length / totalTests) *
          100
        ).toFixed(1)}% of tests meet quality standards`,
        tests: [],
        recommendation:
          "Focus on improving test reliability and performance across the test suite",
      });
    }

    console.log(`Generated ${this.analytics.insights.length} insights`);
  }

  /**
   * Generate comprehensive report
   */
  generateComprehensiveReport() {
    console.log("📋 Generating comprehensive report...");

    const report = {
      metadata: {
        generatedAt: new Date().toISOString(),
        reportVersion: "1.0.0",
        dataPoints: this.analytics.performance.length,
        testCount: Object.keys(this.analytics.trends).length,
        failureCount: this.analytics.failures.length,
      },
      summary: this.generateSummary(),
      trends: this.analytics.trends,
      insights: this.analytics.insights,
      failures: this.analyzeFailures(),
      recommendations: this.generateRecommendations(),
    };

    // Save comprehensive report
    const reportFile = path.join(
      this.reportsDir,
      `comprehensive-test-report-${new Date().toISOString().split("T")[0]}.json`
    );
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

    // Generate HTML report
    this.generateHTMLReport(report);

    // Generate trend charts data
    this.generateTrendCharts();

    console.log(`📄 Comprehensive report saved to: ${reportFile}`);

    return report;
  }

  /**
   * Generate summary statistics
   */
  generateSummary() {
    const totalTests = this.analytics.performance.length;
    const successfulTests = this.analytics.performance.filter(
      (m) => m.success
    ).length;
    const failedTests = this.analytics.performance.filter(
      (m) => !m.success
    ).length;

    const responseTimes = this.analytics.performance.map((m) => m.responseTime);
    const avgResponseTime =
      responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length;
    const p95ResponseTime = responseTimes.sort((a, b) => a - b)[
      Math.floor(responseTimes.length * 0.95)
    ];

    return {
      totalTests: totalTests,
      successfulTests: successfulTests,
      failedTests: failedTests,
      successRate: parseFloat(
        ((successfulTests / totalTests) * 100).toFixed(2)
      ),
      avgResponseTime: parseFloat(avgResponseTime.toFixed(2)),
      p95ResponseTime: parseFloat(p95ResponseTime.toFixed(2)),
      minResponseTime: Math.min(...responseTimes),
      maxResponseTime: Math.max(...responseTimes),
    };
  }

  /**
   * Analyze failure patterns
   */
  analyzeFailures() {
    const failureAnalysis = {
      totalFailures: this.analytics.failures.length,
      failureRate: parseFloat(
        (
          (this.analytics.failures.length / this.analytics.performance.length) *
          100
        ).toFixed(2)
      ),
      commonFailures: {},
      failureTrends: {},
    };

    // Group failures by error type
    this.analytics.failures.forEach((failure) => {
      const errorKey = failure.error || "Unknown error";
      if (!failureAnalysis.commonFailures[errorKey]) {
        failureAnalysis.commonFailures[errorKey] = 0;
      }
      failureAnalysis.commonFailures[errorKey]++;
    });

    // Sort by frequency
    failureAnalysis.commonFailures = Object.entries(
      failureAnalysis.commonFailures
    )
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .reduce((obj, [key, value]) => {
        obj[key] = value;
        return obj;
      }, {});

    return failureAnalysis;
  }

  /**
   * Generate actionable recommendations
   */
  generateRecommendations() {
    const recommendations = [];

    // Performance recommendations
    const slowTests = Object.values(this.analytics.trends).filter(
      (trend) => trend.avgResponseTime > 5000
    );

    if (slowTests.length > 0) {
      recommendations.push({
        category: "Performance",
        priority: "High",
        action: "Optimize slow tests",
        description: `${slowTests.length} tests exceed 5-second response time threshold`,
        impact: "Improved test execution speed and CI/CD pipeline efficiency",
      });
    }

    // Reliability recommendations
    const unreliableTests = Object.values(this.analytics.trends).filter(
      (trend) => trend.successRate < 95
    );

    if (unreliableTests.length > 0) {
      recommendations.push({
        category: "Reliability",
        priority: "Critical",
        action: "Fix failing tests",
        description: `${unreliableTests.length} tests have success rates below 95%`,
        impact: "Improved test reliability and reduced false positives",
      });
    }

    // Monitoring recommendations
    const degradingTests = Object.values(this.analytics.trends).filter(
      (trend) => trend.trend === "degrading"
    );

    if (degradingTests.length > 0) {
      recommendations.push({
        category: "Monitoring",
        priority: "Medium",
        action: "Implement performance monitoring",
        description: `${degradingTests.length} tests show performance degradation`,
        impact:
          "Early detection of performance issues and proactive maintenance",
      });
    }

    return recommendations;
  }

  /**
   * Generate HTML report
   */
  generateHTMLReport(report) {
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <title>Comprehensive Test Report</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; line-height: 1.6; }
        .header { background: #2c3e50; color: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
        .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; margin-bottom: 30px; }
        .summary-card { background: #f8f9fa; padding: 20px; border-radius: 5px; border-left: 4px solid #007bff; }
        .summary-card h3 { margin: 0 0 10px 0; color: #2c3e50; }
        .summary-card .value { font-size: 2em; font-weight: bold; color: #007bff; }
        .insights { margin-bottom: 30px; }
        .insight { background: #fff3cd; border: 1px solid #ffeaa7; padding: 15px; margin-bottom: 10px; border-radius: 5px; }
        .insight.critical { background: #f8d7da; border-color: #f5c6cb; }
        .insight.warning { background: #fff3cd; border-color: #ffeaa7; }
        .insight.info { background: #d1ecf1; border-color: #bee5eb; }
        .recommendations { margin-bottom: 30px; }
        .recommendation { background: #e2e3e5; padding: 15px; margin-bottom: 10px; border-radius: 5px; }
        .recommendation.high { border-left: 4px solid #dc3545; }
        .recommendation.critical { border-left: 4px solid #dc3545; background: #f8d7da; }
        .recommendation.medium { border-left: 4px solid #ffc107; }
        .trends { margin-bottom: 30px; }
        .trend-item { background: #f8f9fa; padding: 15px; margin-bottom: 10px; border-radius: 5px; }
        .trend.improving { border-left: 4px solid #28a745; }
        .trend.degrading { border-left: 4px solid #dc3545; }
        .trend.stable { border-left: 4px solid #6c757d; }
        .trend.mixed { border-left: 4px solid #ffc107; }
    </style>
</head>
<body>
    <div class="header">
        <h1>Comprehensive Test Report</h1>
        <p>Generated on ${new Date(
          report.metadata.generatedAt
        ).toLocaleString()}</p>
    </div>

    <div class="summary">
        <div class="summary-card">
            <h3>Total Tests</h3>
            <div class="value">${report.summary.totalTests}</div>
        </div>
        <div class="summary-card">
            <h3>Success Rate</h3>
            <div class="value">${report.summary.successRate}%</div>
        </div>
        <div class="summary-card">
            <h3>Avg Response Time</h3>
            <div class="value">${report.summary.avgResponseTime}ms</div>
        </div>
        <div class="summary-card">
            <h3>P95 Response Time</h3>
            <div class="value">${report.summary.p95ResponseTime}ms</div>
        </div>
    </div>

    <div class="insights">
        <h2>Key Insights</h2>
        ${report.insights
          .map(
            (insight) => `
            <div class="insight ${insight.severity}">
                <h4>${insight.title}</h4>
                <p>${insight.description}</p>
                <p><strong>Recommendation:</strong> ${
                  insight.recommendation
                }</p>
                ${
                  insight.tests.length > 0
                    ? `<p><strong>Affected Tests:</strong> ${insight.tests.join(
                        ", "
                      )}</p>`
                    : ""
                }
            </div>
        `
          )
          .join("")}
    </div>

    <div class="recommendations">
        <h2>Recommendations</h2>
        ${report.recommendations
          .map(
            (rec) => `
            <div class="recommendation ${rec.priority.toLowerCase()}">
                <h4>${rec.action}</h4>
                <p><strong>Category:</strong> ${
                  rec.category
                } | <strong>Priority:</strong> ${rec.priority}</p>
                <p>${rec.description}</p>
                <p><strong>Impact:</strong> ${rec.impact}</p>
            </div>
        `
          )
          .join("")}
    </div>

    <div class="trends">
        <h2>Test Trends</h2>
        ${Object.values(report.trends)
          .slice(0, 10)
          .map(
            (trend) => `
            <div class="trend-item trend ${trend.trend}">
                <h4>${trend.testName}</h4>
                <p><strong>Success Rate:</strong> ${trend.successRate}% | <strong>Avg Response Time:</strong> ${trend.avgResponseTime}ms</p>
                <p><strong>Trend:</strong> ${trend.trend} | <strong>Data Points:</strong> ${trend.dataPoints}</p>
            </div>
        `
          )
          .join("")}
    </div>
</body>
</html>`;

    const htmlReportFile = path.join(
      this.reportsDir,
      `comprehensive-test-report-${new Date().toISOString().split("T")[0]}.html`
    );
    fs.writeFileSync(htmlReportFile, htmlContent);

    console.log(`📄 HTML report saved to: ${htmlReportFile}`);
  }

  /**
   * Generate trend charts data
   */
  generateTrendCharts() {
    console.log("📊 Generating trend charts data...");

    // Group performance data by date
    const dailyData = {};
    this.analytics.performance.forEach((metric) => {
      const date = new Date(metric.timestamp).toISOString().split("T")[0];
      if (!dailyData[date]) {
        dailyData[date] = {
          date: date,
          totalTests: 0,
          successfulTests: 0,
          avgResponseTime: 0,
          responseTimes: [],
        };
      }

      dailyData[date].totalTests++;
      if (metric.success) {
        dailyData[date].successfulTests++;
      }
      dailyData[date].responseTimes.push(metric.responseTime);
    });

    // Calculate daily averages
    Object.values(dailyData).forEach((day) => {
      day.avgResponseTime =
        day.responseTimes.reduce((sum, time) => sum + time, 0) /
        day.responseTimes.length;
      day.successRate = (day.successfulTests / day.totalTests) * 100;
      delete day.responseTimes; // Remove raw data to reduce file size
    });

    const trendData = {
      daily: Object.values(dailyData).sort(
        (a, b) => new Date(a.date) - new Date(b.date)
      ),
      testTrends: this.analytics.trends,
      generatedAt: new Date().toISOString(),
    };

    const trendFile = path.join(
      this.trendsDir,
      `trend-data-${new Date().toISOString().split("T")[0]}.json`
    );
    fs.writeFileSync(trendFile, JSON.stringify(trendData, null, 2));

    console.log(`📊 Trend data saved to: ${trendFile}`);
  }

  /**
   * Run the complete report generation process
   */
  async run() {
    try {
      console.log("Initializing report directories...");
      this.initializeDirectories();

      console.log("Loading and processing reports...");
      this.loadReports();

      if (this.analytics.performance.length === 0) {
        console.log("No test data available for analysis");
        return;
      }

      console.log("Calculating performance trends...");
      this.calculatePerformanceTrends();

      console.log("Generating insights...");
      this.generateInsights();

      console.log("Generating comprehensive report...");
      const report = this.generateComprehensiveReport();

      console.log("\n✅ Report generation completed successfully");
      console.log(
        `📊 Analyzed ${report.metadata.dataPoints} data points from ${report.metadata.testCount} tests`
      );
      console.log(
        `💡 Generated ${report.insights.length} insights and ${report.recommendations.length} recommendations`
      );
    } catch (error) {
      console.error("❌ Error in report generation:", error.message);
      process.exit(1);
    }
  }
}

// Run the report generator
if (require.main === module) {
  const generator = new TestReportGenerator();
  generator.run();
}

module.exports = TestReportGenerator;
