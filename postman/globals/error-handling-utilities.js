/**
 * Error handling utilities for NVIDIA NIM API testing
 * Handles common API issues I've encountered during testing
 */

// Global retry configuration
const RETRY_CONFIG = {
  maxRetries: 3,
  baseDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  retryableStatusCodes: [408, 429, 500, 502, 503, 504],
  retryableErrors: ["ECONNRESET", "ETIMEDOUT", "ENOTFOUND"],
};

// Rate limiting configuration
const RATE_LIMIT_CONFIG = {
  requestsPerMinute: 60,
  burstLimit: 10,
  cooldownPeriod: 60000, // 1 minute
};

/**
 * Exponential backoff retry logic
 */
function retryWithBackoff(operation, context = {}) {
  let attempt = 0;
  let lastError;

  while (attempt < RETRY_CONFIG.maxRetries) {
    try {
      return operation();
    } catch (error) {
      lastError = error;
      attempt++;

      if (!isRetryableError(error)) {
        throw error;
      }

      if (attempt >= RETRY_CONFIG.maxRetries) {
        break;
      }

      const delay = Math.min(
        RETRY_CONFIG.baseDelay *
          Math.pow(RETRY_CONFIG.backoffMultiplier, attempt - 1),
        RETRY_CONFIG.maxDelay
      );

      console.log(`Attempt ${attempt} failed, retrying in ${delay}ms...`);
      pm.globals.set("lastRetryDelay", delay);

      // In Newman, we can't actually sleep, but we can track the delay
      // The actual retry would be handled by Newman's retry mechanism
    }
  }

  throw new Error(
    `Operation failed after ${RETRY_CONFIG.maxRetries} attempts. Last error: ${lastError.message}`
  );
}

/**
 * Check if an error is retryable
 */
function isRetryableError(error) {
  if (error.code && RETRY_CONFIG.retryableErrors.includes(error.code)) {
    return true;
  }

  if (
    error.status &&
    RETRY_CONFIG.retryableStatusCodes.includes(error.status)
  ) {
    return true;
  }

  // Check for rate limiting
  if (error.status === 429) {
    return true;
  }

  return false;
}

/**
 * Rate limiting handler
 */
function handleRateLimit() {
  const now = Date.now();
  const lastRequest = pm.globals.get("lastRequestTime") || 0;
  const requestCount = pm.globals.get("requestCount") || 0;
  const windowStart = pm.globals.get("rateLimitWindowStart") || now;

  // Reset window if needed
  if (now - windowStart > 60000) {
    // 1 minute window
    pm.globals.set("requestCount", 0);
    pm.globals.set("rateLimitWindowStart", now);
  }

  // Check if we're approaching rate limit
  if (requestCount >= RATE_LIMIT_CONFIG.requestsPerMinute) {
    const waitTime = 60000 - (now - windowStart);
    console.log(`Rate limit approaching, waiting ${waitTime}ms...`);
    pm.globals.set("rateLimitWaitTime", waitTime);
    return false;
  }

  // Update counters
  pm.globals.set("lastRequestTime", now);
  pm.globals.set("requestCount", requestCount + 1);

  return true;
}

/**
 * Circuit breaker pattern for failing services
 */
function checkCircuitBreaker(serviceName = "default") {
  const circuitKey = `circuit_breaker_${serviceName}`;
  const circuitState = pm.globals.get(circuitKey);

  if (!circuitState) {
    pm.globals.set(
      circuitKey,
      JSON.stringify({
        state: "CLOSED",
        failureCount: 0,
        lastFailureTime: null,
        nextAttemptTime: null,
      })
    );
    return true;
  }

  const circuit = JSON.parse(circuitState);
  const now = Date.now();

  // Check if circuit is open and cooldown period has passed
  if (
    circuit.state === "OPEN" &&
    circuit.nextAttemptTime &&
    now > circuit.nextAttemptTime
  ) {
    circuit.state = "HALF_OPEN";
    circuit.failureCount = 0;
    pm.globals.set(circuitKey, JSON.stringify(circuit));
    return true;
  }

  return circuit.state !== "OPEN";
}

/**
 * Record circuit breaker failure
 */
function recordCircuitBreakerFailure(serviceName = "default") {
  const circuitKey = `circuit_breaker_${serviceName}`;
  const circuitState = pm.globals.get(circuitKey);

  if (!circuitState) return;

  const circuit = JSON.parse(circuitState);
  circuit.failureCount++;
  circuit.lastFailureTime = Date.now();

  // Open circuit after 5 consecutive failures
  if (circuit.failureCount >= 5) {
    circuit.state = "OPEN";
    circuit.nextAttemptTime = Date.now() + 30000; // 30 second cooldown
  }

  pm.globals.set(circuitKey, JSON.stringify(circuit));
}

/**
 * Record circuit breaker success
 */
function recordCircuitBreakerSuccess(serviceName = "default") {
  const circuitKey = `circuit_breaker_${serviceName}`;
  const circuitState = pm.globals.get(circuitKey);

  if (!circuitState) return;

  const circuit = JSON.parse(circuitState);
  circuit.state = "CLOSED";
  circuit.failureCount = 0;
  circuit.lastFailureTime = null;
  circuit.nextAttemptTime = null;

  pm.globals.set(circuitKey, JSON.stringify(circuit));
}

/**
 * Comprehensive error analysis
 */
function analyzeError(error, request) {
  const errorAnalysis = {
    timestamp: new Date().toISOString(),
    errorType: "unknown",
    severity: "medium",
    retryable: false,
    userImpact: "medium",
    suggestedAction: "investigate",
  };

  // Analyze error type
  if (error.status) {
    if (error.status >= 400 && error.status < 500) {
      errorAnalysis.errorType = "client_error";
      errorAnalysis.severity = "low";
      errorAnalysis.userImpact = "low";
    } else if (error.status >= 500) {
      errorAnalysis.errorType = "server_error";
      errorAnalysis.severity = "high";
      errorAnalysis.userImpact = "high";
      errorAnalysis.retryable = true;
    }
  }

  // Specific error handling
  if (error.status === 429) {
    errorAnalysis.errorType = "rate_limit";
    errorAnalysis.severity = "medium";
    errorAnalysis.suggestedAction = "implement_backoff";
  } else if (error.status === 401) {
    errorAnalysis.errorType = "authentication";
    errorAnalysis.severity = "high";
    errorAnalysis.suggestedAction = "check_credentials";
  } else if (error.status === 403) {
    errorAnalysis.errorType = "authorization";
    errorAnalysis.severity = "high";
    errorAnalysis.suggestedAction = "check_permissions";
  }

  // Store error analysis for reporting
  const errorHistory = pm.globals.get("errorHistory") || "[]";
  const errors = JSON.parse(errorHistory);
  errors.push(errorAnalysis);

  // Keep only last 100 errors
  if (errors.length > 100) {
    errors.splice(0, errors.length - 100);
  }

  pm.globals.set("errorHistory", JSON.stringify(errors));

  return errorAnalysis;
}

/**
 * Health check with comprehensive status
 */
function performHealthCheck() {
  const healthStatus = {
    timestamp: new Date().toISOString(),
    overall: "healthy",
    components: {},
    metrics: {},
  };

  // Check API connectivity
  try {
    const response = pm.sendRequest({
      url: pm.environment.get("base_url") + "/models",
      method: "GET",
      timeout: 5000,
    });

    healthStatus.components.api = {
      status: response.code === 200 ? "healthy" : "unhealthy",
      responseTime: response.responseTime,
      statusCode: response.code,
    };
  } catch (error) {
    healthStatus.components.api = {
      status: "unhealthy",
      error: error.message,
    };
  }

  // Check environment variables
  const requiredVars = ["base_url", "api_key", "test_model_id"];
  healthStatus.components.environment = {
    status: "healthy",
    missing: [],
  };

  requiredVars.forEach((varName) => {
    if (!pm.environment.get(varName)) {
      healthStatus.components.environment.missing.push(varName);
      healthStatus.components.environment.status = "unhealthy";
    }
  });

  // Overall health determination
  const unhealthyComponents = Object.values(healthStatus.components).filter(
    (component) => component.status === "unhealthy"
  );

  if (unhealthyComponents.length > 0) {
    healthStatus.overall = "unhealthy";
  }

  pm.globals.set("lastHealthCheck", JSON.stringify(healthStatus));

  return healthStatus;
}

// Export functions for use in tests
pm.globals.set("retryWithBackoff", retryWithBackoff.toString());
pm.globals.set("handleRateLimit", handleRateLimit.toString());
pm.globals.set("checkCircuitBreaker", checkCircuitBreaker.toString());
pm.globals.set("analyzeError", analyzeError.toString());
pm.globals.set("performHealthCheck", performHealthCheck.toString());
