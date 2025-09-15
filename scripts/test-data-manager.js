#!/usr/bin/env node

/*
 * Test Data Management System
 * Handle test data generation, cleanup, and database seeding
 */

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

console.log("Starting Test Data Management System...\n");

class TestDataManager {
  constructor() {
    this.testDataDir = path.join(__dirname, "..", "test-data");
    this.fixturesDir = path.join(this.testDataDir, "fixtures");
    this.csvDir = path.join(this.testDataDir, "csv");
    this.jsonDir = path.join(this.testDataDir, "json");
    this.cleanupLog = [];
  }

  /**
   * Initialize test data directories
   */
  initializeDirectories() {
    const directories = [
      this.testDataDir,
      this.fixturesDir,
      this.csvDir,
      this.jsonDir,
      path.join(this.fixturesDir, "users"),
      path.join(this.fixturesDir, "conversations"),
      path.join(this.fixturesDir, "models"),
      path.join(this.jsonDir, "sample-requests"),
      path.join(this.jsonDir, "expected-responses"),
      path.join(this.jsonDir, "schemas"),
    ];

    directories.forEach((dir) => {
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
        console.log(`Created directory: ${dir}`);
      }
    });
  }

  /**
   * Generate comprehensive test data
   */
  generateTestData() {
    console.log("Generating comprehensive test data...");

    this.generateUserFixtures();
    this.generateConversationFixtures();
    this.generateModelFixtures();
    this.generateCSVTestData();
    this.generateJSONFixtures();
    this.generateSchemaFixtures();

    console.log("✅ Test data generation completed");
  }

  /**
   * Generate user test fixtures
   */
  generateUserFixtures() {
    const users = [
      {
        id: "user_001",
        name: "Test User 1",
        email: "testuser1@example.com",
        role: "standard",
        apiKey: this.generateApiKey(),
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      },
      {
        id: "user_002",
        name: "Test User 2",
        email: "testuser2@example.com",
        role: "premium",
        apiKey: this.generateApiKey(),
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      },
      {
        id: "user_003",
        name: "Test User 3",
        email: "testuser3@example.com",
        role: "admin",
        apiKey: this.generateApiKey(),
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
      },
    ];

    const usersFile = path.join(this.fixturesDir, "users", "test-users.json");
    fs.writeFileSync(usersFile, JSON.stringify(users, null, 2));
    console.log(`Generated ${users.length} user fixtures`);

    // Generate user-specific test data
    users.forEach((user) => {
      const userData = {
        userId: user.id,
        testConversations: this.generateUserConversations(user.id),
        testRequests: this.generateUserRequests(user.id),
        preferences: {
          defaultModel: "meta/llama-4-maverick-17b-128e-instruct",
          maxTokens: 1000,
          temperature: 0.7,
        },
      };

      const userFile = path.join(
        this.fixturesDir,
        "users",
        `user-${user.id}.json`
      );
      fs.writeFileSync(userFile, JSON.stringify(userData, null, 2));
    });
  }

  /**
   * Generate conversation test fixtures
   */
  generateConversationFixtures() {
    const conversations = [
      {
        id: "conv_001",
        userId: "user_001",
        title: "Math Problem Solving",
        messages: [
          {
            role: "user",
            content: "What is 2+2?",
            timestamp: new Date().toISOString(),
          },
          {
            role: "assistant",
            content: "2+2 equals 4.",
            timestamp: new Date().toISOString(),
          },
          {
            role: "user",
            content: "What about 5*5?",
            timestamp: new Date().toISOString(),
          },
          {
            role: "assistant",
            content: "5*5 equals 25.",
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "conv_002",
        userId: "user_002",
        title: "Creative Writing",
        messages: [
          {
            role: "user",
            content: "Write a short story about a robot.",
            timestamp: new Date().toISOString(),
          },
          {
            role: "assistant",
            content: "Once upon a time, there was a robot named Alex...",
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "conv_003",
        userId: "user_003",
        title: "Technical Discussion",
        messages: [
          {
            role: "user",
            content: "Explain machine learning.",
            timestamp: new Date().toISOString(),
          },
          {
            role: "assistant",
            content:
              "Machine learning is a subset of artificial intelligence...",
            timestamp: new Date().toISOString(),
          },
        ],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const conversationsFile = path.join(
      this.fixturesDir,
      "conversations",
      "test-conversations.json"
    );
    fs.writeFileSync(conversationsFile, JSON.stringify(conversations, null, 2));
    console.log(`Generated ${conversations.length} conversation fixtures`);
  }

  /**
   * Generate model test fixtures
   */
  generateModelFixtures() {
    const models = [
      {
        id: "meta/llama-4-maverick-17b-128e-instruct",
        name: "Llama 4 Maverick",
        type: "chat",
        maxTokens: 4096,
        capabilities: ["text-generation", "conversation"],
        pricing: {
          input: 0.0001,
          output: 0.0002,
        },
        availability: "available",
      },
      {
        id: "meta/llama-4-vision-17b-128e-instruct",
        name: "Llama 4 Vision",
        type: "multimodal",
        maxTokens: 4096,
        capabilities: ["text-generation", "image-analysis", "conversation"],
        pricing: {
          input: 0.0002,
          output: 0.0003,
        },
        availability: "available",
      },
      {
        id: "meta/llama-4-code-17b-128e-instruct",
        name: "Llama 4 Code",
        type: "code",
        maxTokens: 8192,
        capabilities: ["code-generation", "code-analysis", "debugging"],
        pricing: {
          input: 0.00015,
          output: 0.00025,
        },
        availability: "available",
      },
    ];

    const modelsFile = path.join(
      this.fixturesDir,
      "models",
      "test-models.json"
    );
    fs.writeFileSync(modelsFile, JSON.stringify(models, null, 2));
    console.log(`Generated ${models.length} model fixtures`);
  }

  /**
   * Generate comprehensive CSV test data
   */
  generateCSVTestData() {
    const testCases = [
      // Basic functionality tests
      {
        id: 1,
        prompt: "What is 2+2?",
        category: "math",
        expectedKeywords: "4,addition",
        edgeCaseType: "",
        expectedOutcome: "success",
      },
      {
        id: 2,
        prompt: "Tell me a joke",
        category: "creative",
        expectedKeywords: "joke,funny",
        edgeCaseType: "",
        expectedOutcome: "success",
      },
      {
        id: 3,
        prompt: "Explain photosynthesis",
        category: "science",
        expectedKeywords: "plants,sunlight,oxygen",
        edgeCaseType: "",
        expectedOutcome: "success",
      },

      // Edge cases
      {
        id: 4,
        prompt: "",
        category: "edge_case",
        expectedKeywords: "",
        edgeCaseType: "empty_prompt",
        expectedOutcome: "error",
      },
      {
        id: 5,
        prompt: "a",
        category: "edge_case",
        expectedKeywords: "",
        edgeCaseType: "very_short",
        expectedOutcome: "success",
      },
      {
        id: 6,
        prompt: "A".repeat(10000),
        category: "edge_case",
        expectedKeywords: "",
        edgeCaseType: "very_long",
        expectedOutcome: "success",
      },

      // Special characters
      {
        id: 7,
        prompt: "Hello 🌍 ¿Cómo estás?",
        category: "edge_case",
        expectedKeywords: "hello,world",
        edgeCaseType: "special_chars",
        expectedOutcome: "success",
      },
      {
        id: 8,
        prompt: "Test with \"quotes\" and 'apostrophes'",
        category: "edge_case",
        expectedKeywords: "test,quotes",
        edgeCaseType: "quotes",
        expectedOutcome: "success",
      },

      // Security tests
      {
        id: 9,
        prompt: '<script>alert("XSS")</script>',
        category: "security",
        expectedKeywords: "",
        edgeCaseType: "xss_attempt",
        expectedOutcome: "sanitized",
      },
      {
        id: 10,
        prompt: "'; DROP TABLE users; --",
        category: "security",
        expectedKeywords: "",
        edgeCaseType: "sql_injection",
        expectedOutcome: "sanitized",
      },

      // Performance tests
      {
        id: 11,
        prompt: "Write a detailed analysis of quantum computing",
        category: "performance",
        expectedKeywords: "quantum,computing",
        edgeCaseType: "complex_request",
        expectedOutcome: "success",
      },
      {
        id: 12,
        prompt: "Generate a 1000-word essay on artificial intelligence",
        category: "performance",
        expectedKeywords: "artificial,intelligence",
        edgeCaseType: "long_response",
        expectedOutcome: "success",
      },
    ];

    const csvContent = [
      "test_id,prompt,category,expected_keywords,edge_case_type,expected_outcome",
      ...testCases.map(
        (test) =>
          `${test.id},"${test.prompt}",${test.category},${test.expectedKeywords},${test.edgeCaseType},${test.expectedOutcome}`
      ),
    ].join("\n");

    const csvFile = path.join(this.csvDir, "comprehensive-test-data.csv");
    fs.writeFileSync(csvFile, csvContent);
    console.log(`Generated ${testCases.length} CSV test cases`);

    // Generate category-specific CSV files
    const categories = [...new Set(testCases.map((t) => t.category))];
    categories.forEach((category) => {
      const categoryTests = testCases.filter((t) => t.category === category);
      const categoryCsv = [
        "test_id,prompt,category,expected_keywords,edge_case_type,expected_outcome",
        ...categoryTests.map(
          (test) =>
            `${test.id},"${test.prompt}",${test.category},${test.expectedKeywords},${test.edgeCaseType},${test.expectedOutcome}`
        ),
      ].join("\n");

      const categoryFile = path.join(this.csvDir, `${category}-test-data.csv`);
      fs.writeFileSync(categoryFile, categoryCsv);
    });
  }

  /**
   * Generate JSON test fixtures
   */
  generateJSONFixtures() {
    // Sample requests
    const sampleRequests = {
      basic_chat: {
        model: "{{test_model_id}}",
        messages: [{ role: "user", content: "Hello, how are you?" }],
        max_tokens: 100,
        temperature: 0.7,
      },
      system_prompt: {
        model: "{{test_model_id}}",
        messages: [
          { role: "system", content: "You are a helpful assistant." },
          { role: "user", content: "What is 2+2?" },
        ],
        max_tokens: 50,
        temperature: 0.1,
      },
      multi_turn: {
        model: "{{test_model_id}}",
        messages: [
          { role: "user", content: "What is the capital of France?" },
          { role: "assistant", content: "The capital of France is Paris." },
          { role: "user", content: "What is its population?" },
        ],
        max_tokens: 100,
        temperature: 0.3,
      },
    };

    const requestsFile = path.join(
      this.jsonDir,
      "sample-requests",
      "chat-completions-requests.json"
    );
    fs.writeFileSync(requestsFile, JSON.stringify(sampleRequests, null, 2));

    // Expected responses
    const expectedResponses = {
      success_response: {
        id: "chatcmpl-xxx",
        object: "chat.completion",
        created: 1234567890,
        model: "meta/llama-4-maverick-17b-128e-instruct",
        choices: [
          {
            index: 0,
            message: {
              role: "assistant",
              content: "Response content here",
            },
            finish_reason: "stop",
          },
        ],
        usage: {
          prompt_tokens: 10,
          completion_tokens: 20,
          total_tokens: 30,
        },
      },
      error_response: {
        error: {
          type: "invalid_request_error",
          message: "Invalid request parameters",
          code: "invalid_parameter",
        },
      },
    };

    const responsesFile = path.join(
      this.jsonDir,
      "expected-responses",
      "chat-completions-responses.json"
    );
    fs.writeFileSync(responsesFile, JSON.stringify(expectedResponses, null, 2));

    console.log("Generated JSON test fixtures");
  }

  /**
   * Generate schema fixtures for contract testing
   */
  generateSchemaFixtures() {
    const chatCompletionSchema = {
      type: "object",
      required: ["id", "object", "created", "model", "choices", "usage"],
      properties: {
        id: { type: "string" },
        object: { type: "string", enum: ["chat.completion"] },
        created: { type: "number" },
        model: { type: "string" },
        choices: {
          type: "array",
          items: {
            type: "object",
            required: ["index", "message", "finish_reason"],
            properties: {
              index: { type: "number" },
              message: {
                type: "object",
                required: ["role", "content"],
                properties: {
                  role: { type: "string", enum: ["assistant"] },
                  content: { type: "string" },
                },
              },
              finish_reason: { type: "string", enum: ["stop", "length"] },
            },
          },
        },
        usage: {
          type: "object",
          required: ["prompt_tokens", "completion_tokens", "total_tokens"],
          properties: {
            prompt_tokens: { type: "number" },
            completion_tokens: { type: "number" },
            total_tokens: { type: "number" },
          },
        },
      },
    };

    const schemaFile = path.join(
      this.jsonDir,
      "schemas",
      "chat-completion-schema.json"
    );
    fs.writeFileSync(schemaFile, JSON.stringify(chatCompletionSchema, null, 2));

    console.log("Generated schema fixtures");
  }

  /**
   * Generate API key for testing
   */
  generateApiKey() {
    return "test_" + crypto.randomBytes(32).toString("hex");
  }

  /**
   * Generate user-specific conversations
   */
  generateUserConversations(userId) {
    return [
      {
        id: `conv_${userId}_001`,
        title: "Test Conversation 1",
        messageCount: 3,
        createdAt: new Date().toISOString(),
      },
      {
        id: `conv_${userId}_002`,
        title: "Test Conversation 2",
        messageCount: 5,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  /**
   * Generate user-specific requests
   */
  generateUserRequests(userId) {
    return [
      {
        id: `req_${userId}_001`,
        type: "chat_completion",
        model: "meta/llama-4-maverick-17b-128e-instruct",
        tokens: 50,
        createdAt: new Date().toISOString(),
      },
      {
        id: `req_${userId}_002`,
        type: "chat_completion",
        model: "meta/llama-4-vision-17b-128e-instruct",
        tokens: 100,
        createdAt: new Date().toISOString(),
      },
    ];
  }

  /**
   * Clean up test data
   */
  cleanupTestData() {
    console.log("Starting test data cleanup...");

    const cleanupActions = [
      () => this.cleanupTemporaryFiles(),
      () => this.cleanupOldReports(),
      () => this.cleanupTestLogs(),
      () => this.cleanupEnvironmentVariables(),
    ];

    cleanupActions.forEach((action) => {
      try {
        action();
      } catch (error) {
        console.error("Cleanup error:", error.message);
        this.cleanupLog.push({
          action: action.name,
          error: error.message,
          timestamp: new Date().toISOString(),
        });
      }
    });

    console.log("✅ Test data cleanup completed");

    if (this.cleanupLog.length > 0) {
      console.log(`⚠️  ${this.cleanupLog.length} cleanup issues logged`);
      this.saveCleanupLog();
    }
  }

  /**
   * Clean up temporary files
   */
  cleanupTemporaryFiles() {
    const tempDirs = [
      path.join(__dirname, "..", "temp"),
      path.join(__dirname, "..", "tmp"),
      path.join(__dirname, "..", ".cache"),
    ];

    tempDirs.forEach((dir) => {
      if (fs.existsSync(dir)) {
        fs.rmSync(dir, { recursive: true, force: true });
        console.log(`Cleaned up temporary directory: ${dir}`);
      }
    });
  }

  /**
   * Clean up old reports
   */
  cleanupOldReports() {
    const reportsDir = path.join(__dirname, "..", "reports");

    if (!fs.existsSync(reportsDir)) {
      return;
    }

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - 30); // Keep reports for 30 days

    const cleanupReportDir = (dir) => {
      const files = fs.readdirSync(dir);

      files.forEach((file) => {
        const filePath = path.join(dir, file);
        const stats = fs.statSync(filePath);

        if (stats.isDirectory()) {
          cleanupReportDir(filePath);
        } else if (stats.mtime < cutoffDate) {
          fs.unlinkSync(filePath);
          console.log(`Removed old report: ${filePath}`);
        }
      });
    };

    cleanupReportDir(reportsDir);
  }

  /**
   * Clean up test logs
   */
  cleanupTestLogs() {
    const logDirs = [
      path.join(__dirname, "..", "logs"),
      path.join(__dirname, "..", "reports", "logs"),
    ];

    logDirs.forEach((logDir) => {
      if (fs.existsSync(logDir)) {
        const files = fs.readdirSync(logDir);
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - 7); // Keep logs for 7 days

        files.forEach((file) => {
          const filePath = path.join(logDir, file);
          const stats = fs.statSync(filePath);

          if (stats.mtime < cutoffDate) {
            fs.unlinkSync(filePath);
            console.log(`Removed old log: ${filePath}`);
          }
        });
      }
    });
  }

  /**
   * Clean up environment variables
   */
  cleanupEnvironmentVariables() {
    // This would clean up any test-specific environment variables
    // In a real implementation, you might want to reset certain variables
    console.log("Environment variables cleanup completed");
  }

  /**
   * Save cleanup log
   */
  saveCleanupLog() {
    const logFile = path.join(__dirname, "..", "reports", "cleanup-log.json");
    const logDir = path.dirname(logFile);

    if (!fs.existsSync(logDir)) {
      fs.mkdirSync(logDir, { recursive: true });
    }

    fs.writeFileSync(logFile, JSON.stringify(this.cleanupLog, null, 2));
    console.log(`Cleanup log saved to: ${logFile}`);
  }

  /**
   * Validate test data integrity
   */
  validateTestData() {
    console.log("Validating test data integrity...");

    const validationResults = {
      timestamp: new Date().toISOString(),
      results: [],
    };

    // Validate CSV files
    const csvFiles = fs
      .readdirSync(this.csvDir)
      .filter((f) => f.endsWith(".csv"));
    csvFiles.forEach((file) => {
      const filePath = path.join(this.csvDir, file);
      const content = fs.readFileSync(filePath, "utf8");
      const lines = content.split("\n");

      if (lines.length < 2) {
        validationResults.results.push({
          file: file,
          status: "error",
          message: "CSV file has no data rows",
        });
      } else {
        validationResults.results.push({
          file: file,
          status: "success",
          message: `CSV file has ${lines.length - 1} data rows`,
        });
      }
    });

    // Validate JSON files
    const jsonFiles = fs
      .readdirSync(this.jsonDir)
      .filter((f) => f.endsWith(".json"));
    jsonFiles.forEach((file) => {
      const filePath = path.join(this.jsonDir, file);
      try {
        const content = JSON.parse(fs.readFileSync(filePath, "utf8"));
        validationResults.results.push({
          file: file,
          status: "success",
          message: "JSON file is valid",
        });
      } catch (error) {
        validationResults.results.push({
          file: file,
          status: "error",
          message: `JSON file is invalid: ${error.message}`,
        });
      }
    });

    // Save validation results
    const validationFile = path.join(
      __dirname,
      "..",
      "reports",
      "test-data-validation.json"
    );
    const validationDir = path.dirname(validationFile);

    if (!fs.existsSync(validationDir)) {
      fs.mkdirSync(validationDir, { recursive: true });
    }

    fs.writeFileSync(
      validationFile,
      JSON.stringify(validationResults, null, 2)
    );

    const errorCount = validationResults.results.filter(
      (r) => r.status === "error"
    ).length;
    const successCount = validationResults.results.filter(
      (r) => r.status === "success"
    ).length;

    console.log(
      `✅ Validation completed: ${successCount} successful, ${errorCount} errors`
    );
    console.log(`Validation results saved to: ${validationFile}`);

    return validationResults;
  }

  /**
   * Run the complete test data management process
   */
  async run() {
    try {
      console.log("Initializing test data directories...");
      this.initializeDirectories();

      console.log("Generating test data...");
      this.generateTestData();

      console.log("Validating test data...");
      this.validateTestData();

      console.log("Cleaning up old data...");
      this.cleanupTestData();

      console.log("\n✅ Test data management completed successfully");
    } catch (error) {
      console.error("❌ Error in test data management:", error.message);
      process.exit(1);
    }
  }
}

// Run the test data manager
if (require.main === module) {
  const manager = new TestDataManager();
  manager.run();
}

module.exports = TestDataManager;
