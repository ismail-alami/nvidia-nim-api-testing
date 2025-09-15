#!/usr/bin/env node

/*
 * Monitor API performance metrics and send alerts when thresholds are exceeded
 */

const fs = require("fs");
const path = require("path");

console.log("Starting Performance Monitoring System...\n");

// Performance thresholds
const PERFORMANCE_THRESHOLDS = {
  responseTime: {
    warning: 5000, // 5 seconds
    critical: 10000, // 10 seconds
    max: 15000, // 15 seconds
  },
  successRate: {
    warning: 95, // 95%
    critical: 90, // 90%
    min: 85, // 85%
  },
  errorRate: {
    warning: 5, // 5%
    critical: 10, // 10%
    max: 15, // 15%
  },
  availability: {
    warning: 99, // 99%
    critical: 95, // 95%
    min: 90, // 90%
  },
};

// Alert configuration
const ALERT_CONFIG = {
  enabled: true,
  channels: ["console", "file", "webhook"],
  webhookUrl: process.env.PERFORMANCE_WEBHOOK_URL || null,
  alertCooldown: 300000, // 5 minutes
  maxAlertsPerHour: 10,
};

class PerformanceMonitor {
  constructor() {
    this.alerts = [];
    this.metrics = [];
    this.lastAlertTime = {};
  }

  /**
   * Load performance data from Newman reports
   */
  loadPerformanceData() {
    const reportsDir = path.join(__dirname, "..", "reports", "json");

    if (!fs.existsSync(reportsDir)) {
      console.log("No reports directory found. Creating...");
      fs.mkdirSync(reportsDir, { recursive: true });
      return;
    }

    const reportFiles = fs
      .readdirSync(reportsDir)
      .filter((file) => file.endsWith(".json"))
      .sort()
      .slice(-10); // Last 10 reports

    console.log(`Loading ${reportFiles.length} performance reports...`);

    reportFiles.forEach((file) => {
      try {
        const reportPath = path.join(reportsDir, file);
        const reportData = JSON.parse(fs.readFileSync(reportPath, "utf8"));

        this.processReport(reportData, file);
      } catch (error) {
        console.error(`Error loading report ${file}:`, error.message);
      }
    });
  }

  /**
   * Process a Newman report and extract performance metrics
   */
  processReport(reportData, filename) {
    if (!reportData.run || !reportData.run.executions) {
      return;
    }

    const executions = reportData.run.executions;
    const timestamp = new Date(reportData.run.timings.started);

    executions.forEach((execution) => {
      const metric = {
        timestamp: timestamp,
        testName: execution.item.name,
        responseTime: execution.response.responseTime,
        statusCode: execution.response.code,
        success:
          execution.response.code >= 200 && execution.response.code < 400,
        error: execution.response.code >= 400,
        reportFile: filename,
      };

      this.metrics.push(metric);
    });

    console.log(`Processed ${executions.length} executions from ${filename}`);
  }

  /**
   * Calculate performance statistics
   */
  calculateStatistics() {
    if (this.metrics.length === 0) {
      console.log("No metrics available for analysis");
      return null;
    }

    const totalRequests = this.metrics.length;
    const successfulRequests = this.metrics.filter((m) => m.success).length;
    const failedRequests = this.metrics.filter((m) => m.error).length;

    const responseTimes = this.metrics.map((m) => m.responseTime);
    const avgResponseTime =
      responseTimes.reduce((sum, time) => sum + time, 0) / totalRequests;

    const sortedResponseTimes = responseTimes.sort((a, b) => a - b);
    const p50 = sortedResponseTimes[Math.floor(totalRequests * 0.5)];
    const p95 = sortedResponseTimes[Math.floor(totalRequests * 0.95)];
    const p99 = sortedResponseTimes[Math.floor(totalRequests * 0.99)];

    const successRate = (successfulRequests / totalRequests) * 100;
    const errorRate = (failedRequests / totalRequests) * 100;

    return {
      timestamp: new Date(),
      totalRequests,
      successfulRequests,
      failedRequests,
      successRate: parseFloat(successRate.toFixed(2)),
      errorRate: parseFloat(errorRate.toFixed(2)),
      responseTime: {
        average: parseFloat(avgResponseTime.toFixed(2)),
        p50: parseFloat(p50.toFixed(2)),
        p95: parseFloat(p95.toFixed(2)),
        p99: parseFloat(p99.toFixed(2)),
        min: Math.min(...responseTimes),
        max: Math.max(...responseTimes),
      },
    };
  }

  /**
   * Check performance against thresholds and generate alerts
   */
  checkPerformanceThresholds(stats) {
    if (!stats) return;

    const alerts = [];

    // Response time checks
    if (stats.responseTime.p95 > PERFORMANCE_THRESHOLDS.responseTime.critical) {
      alerts.push({
        type: "critical",
        metric: "response_time_p95",
        value: stats.responseTime.p95,
        threshold: PERFORMANCE_THRESHOLDS.responseTime.critical,
        message: `Critical: P95 response time ${stats.responseTime.p95}ms exceeds threshold ${PERFORMANCE_THRESHOLDS.responseTime.critical}ms`,
      });
    } else if (
      stats.responseTime.p95 > PERFORMANCE_THRESHOLDS.responseTime.warning
    ) {
      alerts.push({
        type: "warning",
        metric: "response_time_p95",
        value: stats.responseTime.p95,
        threshold: PERFORMANCE_THRESHOLDS.responseTime.warning,
        message: `Warning: P95 response time ${stats.responseTime.p95}ms exceeds threshold ${PERFORMANCE_THRESHOLDS.responseTime.warning}ms`,
      });
    }

    // Success rate checks
    if (stats.successRate < PERFORMANCE_THRESHOLDS.successRate.critical) {
      alerts.push({
        type: "critical",
        metric: "success_rate",
        value: stats.successRate,
        threshold: PERFORMANCE_THRESHOLDS.successRate.critical,
        message: `Critical: Success rate ${stats.successRate}% below threshold ${PERFORMANCE_THRESHOLDS.successRate.critical}%`,
      });
    } else if (stats.successRate < PERFORMANCE_THRESHOLDS.successRate.warning) {
      alerts.push({
        type: "warning",
        metric: "success_rate",
        value: stats.successRate,
        threshold: PERFORMANCE_THRESHOLDS.successRate.warning,
        message: `Warning: Success rate ${stats.successRate}% below threshold ${PERFORMANCE_THRESHOLDS.successRate.warning}%`,
      });
    }

    // Error rate checks
    if (stats.errorRate > PERFORMANCE_THRESHOLDS.errorRate.critical) {
      alerts.push({
        type: "critical",
        metric: "error_rate",
        value: stats.errorRate,
        threshold: PERFORMANCE_THRESHOLDS.errorRate.critical,
        message: `Critical: Error rate ${stats.errorRate}% exceeds threshold ${PERFORMANCE_THRESHOLDS.errorRate.critical}%`,
      });
    } else if (stats.errorRate > PERFORMANCE_THRESHOLDS.errorRate.warning) {
      alerts.push({
        type: "warning",
        metric: "error_rate",
        value: stats.errorRate,
        threshold: PERFORMANCE_THRESHOLDS.errorRate.warning,
        message: `Warning: Error rate ${stats.errorRate}% exceeds threshold ${PERFORMANCE_THRESHOLDS.errorRate.warning}%`,
      });
    }

    return alerts;
  }

  /**
   * Send alerts through configured channels
   */
  sendAlerts(alerts) {
    if (!alerts || alerts.length === 0) {
      console.log("No alerts to send");
      return;
    }

    alerts.forEach((alert) => {
      const alertKey = `${alert.type}_${alert.metric}`;
      const now = Date.now();

      // Check cooldown period
      if (
        this.lastAlertTime[alertKey] &&
        now - this.lastAlertTime[alertKey] < ALERT_CONFIG.alertCooldown
      ) {
        console.log(`Alert ${alertKey} in cooldown period, skipping`);
        return;
      }

      this.lastAlertTime[alertKey] = now;

      // Send to console
      if (ALERT_CONFIG.channels.includes("console")) {
        console.log(`🚨 ${alert.message}`);
      }

      // Send to file
      if (ALERT_CONFIG.channels.includes("file")) {
        this.writeAlertToFile(alert);
      }

      // Send to webhook
      if (
        ALERT_CONFIG.channels.includes("webhook") &&
        ALERT_CONFIG.webhookUrl
      ) {
        this.sendWebhookAlert(alert);
      }
    });
  }

  /**
   * Write alert to file
   */
  writeAlertToFile(alert) {
    const alertsDir = path.join(__dirname, "..", "reports", "alerts");

    if (!fs.existsSync(alertsDir)) {
      fs.mkdirSync(alertsDir, { recursive: true });
    }

    const alertFile = path.join(
      alertsDir,
      `alerts-${new Date().toISOString().split("T")[0]}.log`
    );
    const alertEntry = `${new Date().toISOString()} - ${alert.type.toUpperCase()}: ${
      alert.message
    }\n`;

    fs.appendFileSync(alertFile, alertEntry);
  }

  /**
   * Send alert to webhook
   */
  async sendWebhookAlert(alert) {
    try {
      const fetch = require("node-fetch");

      const webhookData = {
        timestamp: new Date().toISOString(),
        type: alert.type,
        metric: alert.metric,
        value: alert.value,
        threshold: alert.threshold,
        message: alert.message,
        source: "nvidia-nim-api-testing",
      };

      const response = await fetch(ALERT_CONFIG.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(webhookData),
      });

      if (response.ok) {
        console.log(`Webhook alert sent successfully for ${alert.metric}`);
      } else {
        console.error(`Failed to send webhook alert: ${response.status}`);
      }
    } catch (error) {
      console.error("Error sending webhook alert:", error.message);
    }
  }

  /**
   * Generate performance report
   */
  generateReport(stats) {
    if (!stats) {
      console.log("No statistics available for report generation");
      return;
    }

    const report = {
      timestamp: stats.timestamp,
      summary: {
        totalRequests: stats.totalRequests,
        successRate: `${stats.successRate}%`,
        errorRate: `${stats.errorRate}%`,
        averageResponseTime: `${stats.responseTime.average}ms`,
      },
      performance: {
        responseTime: stats.responseTime,
        thresholds: PERFORMANCE_THRESHOLDS,
      },
      recommendations: this.generateRecommendations(stats),
    };

    // Save report to file
    const reportsDir = path.join(__dirname, "..", "reports", "performance");

    if (!fs.existsSync(reportsDir)) {
      fs.mkdirSync(reportsDir, { recursive: true });
    }

    const reportFile = path.join(
      reportsDir,
      `performance-report-${new Date().toISOString().split("T")[0]}.json`
    );
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

    console.log(`Performance report saved to: ${reportFile}`);

    return report;
  }

  /**
   * Generate performance recommendations
   */
  generateRecommendations(stats) {
    const recommendations = [];

    if (stats.responseTime.p95 > PERFORMANCE_THRESHOLDS.responseTime.warning) {
      recommendations.push({
        type: "performance",
        priority: "high",
        message:
          "Consider optimizing API response times or increasing server capacity",
      });
    }

    if (stats.successRate < PERFORMANCE_THRESHOLDS.successRate.warning) {
      recommendations.push({
        type: "reliability",
        priority: "high",
        message: "Investigate and fix failing requests to improve success rate",
      });
    }

    if (stats.errorRate > PERFORMANCE_THRESHOLDS.errorRate.warning) {
      recommendations.push({
        type: "stability",
        priority: "medium",
        message: "Review error handling and improve input validation",
      });
    }

    if (recommendations.length === 0) {
      recommendations.push({
        type: "maintenance",
        priority: "low",
        message:
          "Performance is within acceptable thresholds. Continue monitoring.",
      });
    }

    return recommendations;
  }

  /**
   * Run the complete monitoring process
   */
  async run() {
    try {
      console.log("Loading performance data...");
      this.loadPerformanceData();

      console.log("Calculating statistics...");
      const stats = this.calculateStatistics();

      if (stats) {
        console.log("\n📊 Performance Statistics:");
        console.log(`Total Requests: ${stats.totalRequests}`);
        console.log(`Success Rate: ${stats.successRate}%`);
        console.log(`Error Rate: ${stats.errorRate}%`);
        console.log(`Average Response Time: ${stats.responseTime.average}ms`);
        console.log(`P95 Response Time: ${stats.responseTime.p95}ms`);
        console.log(`P99 Response Time: ${stats.responseTime.p99}ms`);

        console.log("\n🔍 Checking performance thresholds...");
        const alerts = this.checkPerformanceThresholds(stats);

        if (alerts && alerts.length > 0) {
          console.log(`\n⚠️  Generated ${alerts.length} alerts:`);
          alerts.forEach((alert) => {
            console.log(`  - ${alert.message}`);
          });

          console.log("\n📤 Sending alerts...");
          this.sendAlerts(alerts);
        } else {
          console.log(
            "✅ All performance metrics within acceptable thresholds"
          );
        }

        console.log("\n📋 Generating performance report...");
        this.generateReport(stats);
      }

      console.log("\n✅ Performance monitoring completed successfully");
    } catch (error) {
      console.error("❌ Error in performance monitoring:", error.message);
      process.exit(1);
    }
  }
}

// Run the performance monitor
if (require.main === module) {
  const monitor = new PerformanceMonitor();
  monitor.run();
}

module.exports = PerformanceMonitor;
