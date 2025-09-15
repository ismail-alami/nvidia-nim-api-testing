#!/usr/bin/env node

/*
 * Production Monitoring and Alerting System
 * Monitors production API health, performance, and compliance with automated alerting
 */

const fs = require("fs");
const path = require("path");

console.log("Starting Production Monitoring System...\n");

class ProductionMonitor {
  constructor() {
    this.monitoringConfig = {
      healthCheckInterval: 60000, // 1 minute
      performanceThresholds: {
        responseTime: {
          warning: 5000,
          critical: 10000,
        },
        successRate: {
          warning: 95,
          critical: 90,
        },
        availability: {
          warning: 99,
          critical: 95,
        },
      },
      alerting: {
        enabled: true,
        channels: ["console", "file", "webhook"],
        webhookUrl: process.env.MONITORING_WEBHOOK_URL,
        alertCooldown: 300000, // 5 minutes
        escalationLevels: [
          { threshold: 1, delay: 0 },
          { threshold: 3, delay: 300000 }, // 5 minutes
          { threshold: 5, delay: 900000 }, // 15 minutes
        ],
      },
      compliance: {
        gdpr: {
          enabled: true,
          dataRetentionDays: 30,
          auditLogging: true,
        },
        sox: {
          enabled: true,
          auditTrail: true,
          changeTracking: true,
        },
        pci: {
          enabled: false, // Not applicable for this API
          encryptionRequired: false,
        },
      },
    };

    this.monitoringData = {
      healthChecks: [],
      performanceMetrics: [],
      alerts: [],
      complianceLogs: [],
    };

    this.alertHistory = new Map();
    this.isRunning = false;
  }

  /**
   * Initialize monitoring system
   */
  initialize() {
    console.log("🔧 Initializing production monitoring system...");

    // Create monitoring directories
    const directories = [
      "reports/monitoring",
      "reports/alerts",
      "reports/compliance",
      "logs/monitoring",
    ];

    directories.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
      }
    });

    // Load existing monitoring data
    this.loadMonitoringData();

    console.log("✅ Monitoring system initialized");
  }

  /**
   * Load existing monitoring data
   */
  loadMonitoringData() {
    const dataFile = "reports/monitoring/monitoring-data.json";

    if (fs.existsSync(dataFile)) {
      try {
        const data = JSON.parse(fs.readFileSync(dataFile, "utf8"));
        this.monitoringData = { ...this.monitoringData, ...data };
        console.log(
          `Loaded ${this.monitoringData.healthChecks.length} health checks and ${this.monitoringData.alerts.length} alerts`
        );
      } catch (error) {
        console.error("Error loading monitoring data:", error.message);
      }
    }
  }

  /**
   * Save monitoring data
   */
  saveMonitoringData() {
    const dataFile = "reports/monitoring/monitoring-data.json";

    try {
      fs.writeFileSync(dataFile, JSON.stringify(this.monitoringData, null, 2));
    } catch (error) {
      console.error("Error saving monitoring data:", error.message);
    }
  }

  /**
   * Perform health check
   */
  async performHealthCheck() {
    const healthCheck = {
      timestamp: new Date().toISOString(),
      status: "unknown",
      components: {},
      overallHealth: "unknown",
    };

    try {
      // Check API connectivity
      const apiHealth = await this.checkApiHealth();
      healthCheck.components.api = apiHealth;

      // Check database connectivity (if applicable)
      const dbHealth = await this.checkDatabaseHealth();
      healthCheck.components.database = dbHealth;

      // Check external dependencies
      const depsHealth = await this.checkDependenciesHealth();
      healthCheck.components.dependencies = depsHealth;

      // Determine overall health
      const componentStatuses = Object.values(healthCheck.components).map(
        (comp) => comp.status
      );
      if (componentStatuses.every((status) => status === "healthy")) {
        healthCheck.overallHealth = "healthy";
        healthCheck.status = "healthy";
      } else if (componentStatuses.some((status) => status === "critical")) {
        healthCheck.overallHealth = "critical";
        healthCheck.status = "critical";
      } else {
        healthCheck.overallHealth = "degraded";
        healthCheck.status = "degraded";
      }
    } catch (error) {
      healthCheck.status = "error";
      healthCheck.overallHealth = "error";
      healthCheck.error = error.message;
    }

    // Store health check
    this.monitoringData.healthChecks.push(healthCheck);

    // Keep only last 1000 health checks
    if (this.monitoringData.healthChecks.length > 1000) {
      this.monitoringData.healthChecks =
        this.monitoringData.healthChecks.slice(-1000);
    }

    // Check for health alerts
    await this.checkHealthAlerts(healthCheck);

    return healthCheck;
  }

  /**
   * Check API health
   */
  async checkApiHealth() {
    try {
      const fetch = require("node-fetch");
      const startTime = Date.now();

      const response = await fetch(process.env.API_BASE_URL + "/models", {
        method: "GET",
        headers: {
          Authorization: `Bearer ${process.env.API_KEY}`,
          "User-Agent": "ProductionMonitor/1.0",
        },
        timeout: 10000,
      });

      const responseTime = Date.now() - startTime;
      const isHealthy =
        response.ok &&
        responseTime <
          this.monitoringConfig.performanceThresholds.responseTime.warning;

      return {
        status: isHealthy ? "healthy" : "degraded",
        responseTime: responseTime,
        statusCode: response.status,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      return {
        status: "critical",
        error: error.message,
        timestamp: new Date().toISOString(),
      };
    }
  }

  /**
   * Check database health (placeholder)
   */
  async checkDatabaseHealth() {
    // In a real implementation, this would check database connectivity
    return {
      status: "healthy",
      responseTime: 10,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Check external dependencies health
   */
  async checkDependenciesHealth() {
    const dependencies = [
      { name: "nvidia-api", url: process.env.API_BASE_URL },
      { name: "monitoring-service", url: process.env.MONITORING_SERVICE_URL },
    ];

    const results = {};

    for (const dep of dependencies) {
      if (!dep.url) continue;

      try {
        const fetch = require("node-fetch");
        const startTime = Date.now();

        const response = await fetch(dep.url, {
          method: "GET",
          timeout: 5000,
        });

        const responseTime = Date.now() - startTime;
        results[dep.name] = {
          status: response.ok ? "healthy" : "degraded",
          responseTime: responseTime,
          statusCode: response.status,
          timestamp: new Date().toISOString(),
        };
      } catch (error) {
        results[dep.name] = {
          status: "critical",
          error: error.message,
          timestamp: new Date().toISOString(),
        };
      }
    }

    return results;
  }

  /**
   * Check for health alerts
   */
  async checkHealthAlerts(healthCheck) {
    if (healthCheck.overallHealth === "healthy") {
      return;
    }

    const alert = {
      id: `health-${Date.now()}`,
      type: "health",
      severity:
        healthCheck.overallHealth === "critical" ? "critical" : "warning",
      title: `API Health Check ${healthCheck.overallHealth}`,
      description: `API health check returned ${healthCheck.overallHealth} status`,
      timestamp: new Date().toISOString(),
      data: healthCheck,
      acknowledged: false,
    };

    await this.sendAlert(alert);
  }

  /**
   * Collect performance metrics
   */
  async collectPerformanceMetrics() {
    console.log("📊 Collecting performance metrics...");

    try {
      const fetch = require("node-fetch");
      const metrics = {
        timestamp: new Date().toISOString(),
        responseTime: 0,
        successRate: 0,
        throughput: 0,
        errorRate: 0,
      };

      // Perform test requests to measure performance
      const testRequests = 10;
      const results = [];

      for (let i = 0; i < testRequests; i++) {
        try {
          const startTime = Date.now();
          const response = await fetch(process.env.API_BASE_URL + "/models", {
            method: "GET",
            headers: {
              Authorization: `Bearer ${process.env.API_KEY}`,
            },
            timeout: 10000,
          });

          const responseTime = Date.now() - startTime;
          results.push({
            responseTime: responseTime,
            success: response.ok,
            statusCode: response.status,
          });
        } catch (error) {
          results.push({
            responseTime: 0,
            success: false,
            error: error.message,
          });
        }
      }

      // Calculate metrics
      const successfulRequests = results.filter((r) => r.success).length;
      const totalResponseTime = results.reduce(
        (sum, r) => sum + r.responseTime,
        0
      );

      metrics.responseTime = totalResponseTime / results.length;
      metrics.successRate = (successfulRequests / results.length) * 100;
      metrics.throughput = results.length; // requests per minute
      metrics.errorRate =
        ((results.length - successfulRequests) / results.length) * 100;

      // Store metrics
      this.monitoringData.performanceMetrics.push(metrics);

      // Keep only last 1000 metrics
      if (this.monitoringData.performanceMetrics.length > 1000) {
        this.monitoringData.performanceMetrics =
          this.monitoringData.performanceMetrics.slice(-1000);
      }

      // Check for performance alerts
      await this.checkPerformanceAlerts(metrics);

      return metrics;
    } catch (error) {
      console.error("Error collecting performance metrics:", error.message);
      return null;
    }
  }

  /**
   * Check for performance alerts
   */
  async checkPerformanceAlerts(metrics) {
    const alerts = [];

    // Response time alert
    if (
      metrics.responseTime >
      this.monitoringConfig.performanceThresholds.responseTime.critical
    ) {
      alerts.push({
        id: `perf-response-time-${Date.now()}`,
        type: "performance",
        severity: "critical",
        title: "High Response Time",
        description: `API response time is ${metrics.responseTime.toFixed(
          2
        )}ms, exceeding critical threshold`,
        timestamp: new Date().toISOString(),
        data: metrics,
      });
    } else if (
      metrics.responseTime >
      this.monitoringConfig.performanceThresholds.responseTime.warning
    ) {
      alerts.push({
        id: `perf-response-time-${Date.now()}`,
        type: "performance",
        severity: "warning",
        title: "Elevated Response Time",
        description: `API response time is ${metrics.responseTime.toFixed(
          2
        )}ms, exceeding warning threshold`,
        timestamp: new Date().toISOString(),
        data: metrics,
      });
    }

    // Success rate alert
    if (
      metrics.successRate <
      this.monitoringConfig.performanceThresholds.successRate.critical
    ) {
      alerts.push({
        id: `perf-success-rate-${Date.now()}`,
        type: "performance",
        severity: "critical",
        title: "Low Success Rate",
        description: `API success rate is ${metrics.successRate.toFixed(
          2
        )}%, below critical threshold`,
        timestamp: new Date().toISOString(),
        data: metrics,
      });
    } else if (
      metrics.successRate <
      this.monitoringConfig.performanceThresholds.successRate.warning
    ) {
      alerts.push({
        id: `perf-success-rate-${Date.now()}`,
        type: "performance",
        severity: "warning",
        title: "Reduced Success Rate",
        description: `API success rate is ${metrics.successRate.toFixed(
          2
        )}%, below warning threshold`,
        timestamp: new Date().toISOString(),
        data: metrics,
      });
    }

    // Send alerts
    for (const alert of alerts) {
      await this.sendAlert(alert);
    }
  }

  /**
   * Send alert through configured channels
   */
  async sendAlert(alert) {
    // Check alert cooldown
    const alertKey = `${alert.type}-${alert.severity}`;
    const lastAlertTime = this.alertHistory.get(alertKey);
    const now = Date.now();

    if (
      lastAlertTime &&
      now - lastAlertTime < this.monitoringConfig.alerting.alertCooldown
    ) {
      console.log(`Alert ${alertKey} in cooldown period, skipping`);
      return;
    }

    this.alertHistory.set(alertKey, now);

    // Store alert
    this.monitoringData.alerts.push(alert);

    // Keep only last 1000 alerts
    if (this.monitoringData.alerts.length > 1000) {
      this.monitoringData.alerts = this.monitoringData.alerts.slice(-1000);
    }

    // Send to console
    if (this.monitoringConfig.alerting.channels.includes("console")) {
      const emoji = alert.severity === "critical" ? "🚨" : "⚠️";
      console.log(
        `${emoji} ${alert.severity.toUpperCase()}: ${alert.title} - ${
          alert.description
        }`
      );
    }

    // Send to file
    if (this.monitoringConfig.alerting.channels.includes("file")) {
      this.writeAlertToFile(alert);
    }

    // Send to webhook
    if (
      this.monitoringConfig.alerting.channels.includes("webhook") &&
      this.monitoringConfig.alerting.webhookUrl
    ) {
      await this.sendWebhookAlert(alert);
    }
  }

  /**
   * Write alert to file
   */
  writeAlertToFile(alert) {
    const alertFile = `reports/alerts/alerts-${
      new Date().toISOString().split("T")[0]
    }.log`;
    const alertEntry = `${new Date().toISOString()} - ${alert.severity.toUpperCase()}: ${
      alert.title
    } - ${alert.description}\n`;

    fs.appendFileSync(alertFile, alertEntry);
  }

  /**
   * Send alert to webhook
   */
  async sendWebhookAlert(alert) {
    try {
      const fetch = require("node-fetch");

      const webhookData = {
        timestamp: alert.timestamp,
        type: alert.type,
        severity: alert.severity,
        title: alert.title,
        description: alert.description,
        data: alert.data,
        source: "nvidia-nim-api-monitoring",
      };

      const response = await fetch(this.monitoringConfig.alerting.webhookUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(webhookData),
      });

      if (response.ok) {
        console.log(`Webhook alert sent successfully for ${alert.type}`);
      } else {
        console.error(`Failed to send webhook alert: ${response.status}`);
      }
    } catch (error) {
      console.error("Error sending webhook alert:", error.message);
    }
  }

  /**
   * Perform compliance checks
   */
  async performComplianceChecks() {
    console.log("🔒 Performing compliance checks...");

    const complianceLog = {
      timestamp: new Date().toISOString(),
      checks: {},
    };

    // GDPR compliance
    if (this.monitoringConfig.compliance.gdpr.enabled) {
      complianceLog.checks.gdpr = await this.checkGDPRCompliance();
    }

    // SOX compliance
    if (this.monitoringConfig.compliance.sox.enabled) {
      complianceLog.checks.sox = await this.checkSOXCompliance();
    }

    // PCI compliance
    if (this.monitoringConfig.compliance.pci.enabled) {
      complianceLog.checks.pci = await this.checkPCICompliance();
    }

    // Store compliance log
    this.monitoringData.complianceLogs.push(complianceLog);

    // Keep only last 1000 compliance logs
    if (this.monitoringData.complianceLogs.length > 1000) {
      this.monitoringData.complianceLogs =
        this.monitoringData.complianceLogs.slice(-1000);
    }

    return complianceLog;
  }

  /**
   * Check GDPR compliance
   */
  async checkGDPRCompliance() {
    const gdprCheck = {
      status: "compliant",
      issues: [],
      timestamp: new Date().toISOString(),
    };

    // Check data retention
    const dataRetentionDays =
      this.monitoringConfig.compliance.gdpr.dataRetentionDays;
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - dataRetentionDays);

    // Check if old data exists
    const oldData = this.monitoringData.healthChecks.filter(
      (check) => new Date(check.timestamp) < cutoffDate
    );

    if (oldData.length > 0) {
      gdprCheck.issues.push({
        type: "data_retention",
        description: `${oldData.length} health checks older than ${dataRetentionDays} days found`,
        severity: "warning",
      });
    }

    // Check audit logging
    if (this.monitoringConfig.compliance.gdpr.auditLogging) {
      gdprCheck.auditLogging = "enabled";
    }

    return gdprCheck;
  }

  /**
   * Check SOX compliance
   */
  async checkSOXCompliance() {
    const soxCheck = {
      status: "compliant",
      issues: [],
      timestamp: new Date().toISOString(),
    };

    // Check audit trail
    if (this.monitoringConfig.compliance.sox.auditTrail) {
      soxCheck.auditTrail = "enabled";
    }

    // Check change tracking
    if (this.monitoringConfig.compliance.sox.changeTracking) {
      soxCheck.changeTracking = "enabled";
    }

    return soxCheck;
  }

  /**
   * Check PCI compliance
   */
  async checkPCICompliance() {
    const pciCheck = {
      status: "not_applicable",
      issues: [],
      timestamp: new Date().toISOString(),
    };

    // PCI compliance is not applicable for this API
    pciCheck.status = "not_applicable";
    pciCheck.reason = "API does not handle payment card data";

    return pciCheck;
  }

  /**
   * Generate monitoring report
   */
  generateMonitoringReport() {
    console.log("📋 Generating monitoring report...");

    const report = {
      metadata: {
        generatedAt: new Date().toISOString(),
        reportVersion: "1.0.0",
        monitoringPeriod: {
          start:
            this.monitoringData.healthChecks.length > 0
              ? this.monitoringData.healthChecks[0].timestamp
              : null,
          end: new Date().toISOString(),
        },
      },
      summary: this.generateMonitoringSummary(),
      healthChecks: this.monitoringData.healthChecks.slice(-100), // Last 100
      performanceMetrics: this.monitoringData.performanceMetrics.slice(-100), // Last 100
      alerts: this.monitoringData.alerts.slice(-50), // Last 50
      compliance: this.monitoringData.complianceLogs.slice(-10), // Last 10
      recommendations: this.generateMonitoringRecommendations(),
    };

    // Save report
    const reportFile = `reports/monitoring/monitoring-report-${
      new Date().toISOString().split("T")[0]
    }.json`;
    fs.writeFileSync(reportFile, JSON.stringify(report, null, 2));

    console.log(`📄 Monitoring report saved to: ${reportFile}`);

    return report;
  }

  /**
   * Generate monitoring summary
   */
  generateMonitoringSummary() {
    const healthChecks = this.monitoringData.healthChecks;
    const performanceMetrics = this.monitoringData.performanceMetrics;
    const alerts = this.monitoringData.alerts;

    const summary = {
      totalHealthChecks: healthChecks.length,
      healthyChecks: healthChecks.filter((h) => h.overallHealth === "healthy")
        .length,
      degradedChecks: healthChecks.filter((h) => h.overallHealth === "degraded")
        .length,
      criticalChecks: healthChecks.filter((h) => h.overallHealth === "critical")
        .length,
      totalAlerts: alerts.length,
      criticalAlerts: alerts.filter((a) => a.severity === "critical").length,
      warningAlerts: alerts.filter((a) => a.severity === "warning").length,
    };

    if (performanceMetrics.length > 0) {
      const avgResponseTime =
        performanceMetrics.reduce((sum, m) => sum + m.responseTime, 0) /
        performanceMetrics.length;
      const avgSuccessRate =
        performanceMetrics.reduce((sum, m) => sum + m.successRate, 0) /
        performanceMetrics.length;

      summary.avgResponseTime = parseFloat(avgResponseTime.toFixed(2));
      summary.avgSuccessRate = parseFloat(avgSuccessRate.toFixed(2));
    }

    return summary;
  }

  /**
   * Generate monitoring recommendations
   */
  generateMonitoringRecommendations() {
    const recommendations = [];

    const recentAlerts = this.monitoringData.alerts.filter(
      (alert) =>
        new Date(alert.timestamp) > new Date(Date.now() - 24 * 60 * 60 * 1000)
    );

    if (recentAlerts.length > 10) {
      recommendations.push({
        category: "Alerting",
        priority: "High",
        action: "Review alert thresholds",
        description: `${recentAlerts.length} alerts generated in the last 24 hours`,
        impact: "Reduce alert fatigue and improve response times",
      });
    }

    const criticalAlerts = recentAlerts.filter(
      (alert) => alert.severity === "critical"
    );
    if (criticalAlerts.length > 0) {
      recommendations.push({
        category: "Reliability",
        priority: "Critical",
        action: "Investigate critical issues",
        description: `${criticalAlerts.length} critical alerts in the last 24 hours`,
        impact: "Improve system reliability and user experience",
      });
    }

    return recommendations;
  }

  /**
   * Start monitoring
   */
  async startMonitoring() {
    console.log("🚀 Starting production monitoring...");
    this.isRunning = true;

    while (this.isRunning) {
      try {
        // Perform health check
        await this.performHealthCheck();

        // Collect performance metrics
        await this.collectPerformanceMetrics();

        // Perform compliance checks
        await this.performComplianceChecks();

        // Save monitoring data
        this.saveMonitoringData();

        // Wait for next interval
        await new Promise((resolve) =>
          setTimeout(resolve, this.monitoringConfig.healthCheckInterval)
        );
      } catch (error) {
        console.error("Error in monitoring loop:", error.message);
        await new Promise((resolve) => setTimeout(resolve, 30000)); // Wait 30 seconds before retry
      }
    }
  }

  /**
   * Stop monitoring
   */
  stopMonitoring() {
    console.log("🛑 Stopping production monitoring...");
    this.isRunning = false;
  }

  /**
   * Run monitoring for a specific duration
   */
  async run(duration = 0) {
    try {
      this.initialize();

      if (duration > 0) {
        console.log(`Running monitoring for ${duration} minutes...`);
        setTimeout(() => this.stopMonitoring(), duration * 60 * 1000);
      }

      await this.startMonitoring();
    } catch (error) {
      console.error("❌ Error in production monitoring:", error.message);
      process.exit(1);
    }
  }
}

// Run the production monitor
if (require.main === module) {
  const monitor = new ProductionMonitor();

  const duration = process.argv[2] ? parseInt(process.argv[2]) : 0;
  monitor.run(duration);
}

module.exports = ProductionMonitor;
