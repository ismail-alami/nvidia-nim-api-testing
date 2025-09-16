const { test, expect } = require("@playwright/test");

// Load environment variables
require("dotenv").config();

const API_KEY = process.env.NVIDIA_API_KEY_DEV;
const BASE_URL = (
  process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
).replace(/\/$/, "");
const MODEL_ID =
  process.env.DEFAULT_MODEL || "meta/llama-4-maverick-17b-128e-instruct";

test.describe("NVIDIA NIM API - Performance Tests", () => {
  test.beforeEach(async () => {
    expect(
      API_KEY,
      "NVIDIA_API_KEY_DEV environment variable is required"
    ).toBeTruthy();
  });

  test("Handles concurrent requests", async ({ request }) => {
    const concurrentRequests = 5;
    const promises = [];

    const startTime = Date.now();

    // Send multiple concurrent requests
    for (let i = 0; i < concurrentRequests; i++) {
      const promise = request.post(`${BASE_URL}/chat/completions`, {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        data: {
          model: MODEL_ID,
          messages: [
            {
              role: "user",
              content: `Request ${i + 1}: What is ${i + 1} + ${i + 1}?`,
            },
          ],
          max_tokens: 20,
          temperature: 0.1,
        },
      });
      promises.push(promise);
    }

    // Wait for all requests to complete
    const responses = await Promise.all(promises);
    const endTime = Date.now();
    const totalTime = endTime - startTime;

    // Check all requests succeeded
    responses.forEach((response, index) => {
      expect(response.status()).toBe(200);
      console.log(
        `Request ${index + 1} completed with status ${response.status()}`
      );
    });

    console.log(
      `Completed ${concurrentRequests} concurrent requests in ${totalTime}ms`
    );
    console.log(
      `Average time per request: ${totalTime / concurrentRequests}ms`
    );

    // Performance should be reasonable (not too slow)
    expect(totalTime).toBeLessThan(30000); // 30 seconds max for 5 requests
  });

  test("Handles large payload", async ({ request }) => {
    // Create a large prompt
    const largePrompt =
      "Write a detailed analysis of " + "artificial intelligence ".repeat(100);

    const startTime = Date.now();

    const response = await request.post(`${BASE_URL}/chat/completions`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
      data: {
        model: MODEL_ID,
        messages: [{ role: "user", content: largePrompt }],
        max_tokens: 100,
        temperature: 0.7,
      },
    });

    const responseTime = Date.now() - startTime;

    expect(response.status()).toBe(200);

    const responseData = await response.json();
    const responseSize = JSON.stringify(responseData).length;

    console.log(`Large payload response time: ${responseTime}ms`);
    console.log(`Response size: ${responseSize} bytes`);

    // Large payloads can take longer, but should still be reasonable
    expect(responseTime).toBeLessThan(60000); // 60 seconds max
  });

  test("Response time varies by prompt complexity", async ({ request }) => {
    const testCases = [
      { prompt: "Hi", expectedMaxTime: 2000 },
      { prompt: "What is 2+2?", expectedMaxTime: 3000 },
      {
        prompt: "Write a Python function to reverse a string",
        expectedMaxTime: 15000,
      },
      { prompt: "Explain quantum computing in detail", expectedMaxTime: 20000 },
    ];

    const results = [];

    for (const testCase of testCases) {
      // Add delay between requests to avoid rate limiting
      if (testCases.indexOf(testCase) > 0) {
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      const startTime = Date.now();

      const response = await request.post(`${BASE_URL}/chat/completions`, {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        data: {
          model: MODEL_ID,
          messages: [{ role: "user", content: testCase.prompt }],
          max_tokens: 50,
          temperature: 0.1,
        },
      });

      const responseTime = Date.now() - startTime;

      // Handle rate limiting gracefully
      if (response.status() === 429) {
        console.log(
          `Rate limited for prompt: "${testCase.prompt.substring(0, 30)}..."`
        );
        // Skip this test case if rate limited
        continue;
      }

      expect(response.status()).toBe(200);
      expect(responseTime).toBeLessThan(testCase.expectedMaxTime);

      results.push({
        prompt: testCase.prompt.substring(0, 30) + "...",
        responseTime: responseTime,
      });

      console.log(
        `"${testCase.prompt.substring(0, 30)}..." took ${responseTime}ms`
      );
    }

    // Log performance summary
    console.log("\nPerformance Summary:");
    results.forEach((result) => {
      console.log(`${result.prompt}: ${result.responseTime}ms`);
    });
  });

  test("Handles rate limiting gracefully", async ({ request }) => {
    // Send requests rapidly to test rate limiting
    const rapidRequests = 10;
    const promises = [];

    for (let i = 0; i < rapidRequests; i++) {
      const promise = request.post(`${BASE_URL}/chat/completions`, {
        headers: {
          Authorization: `Bearer ${API_KEY}`,
          "Content-Type": "application/json",
        },
        data: {
          model: MODEL_ID,
          messages: [{ role: "user", content: `Test ${i + 1}` }],
          max_tokens: 10,
          temperature: 0.1,
        },
      });
      promises.push(promise);
    }

    const responses = await Promise.allSettled(promises);

    let successCount = 0;
    let rateLimitCount = 0;

    responses.forEach((result, index) => {
      if (result.status === "fulfilled") {
        if (result.value.status() === 200) {
          successCount++;
        } else if (result.value.status() === 429) {
          rateLimitCount++;
          console.log(`Request ${index + 1} hit rate limit`);
        }
      }
    });

    console.log(`Successful requests: ${successCount}`);
    console.log(`Rate limited requests: ${rateLimitCount}`);

    // At least some requests should succeed, or all should be rate limited (which is also valid)
    if (successCount === 0 && rateLimitCount > 0) {
      console.log("All requests were rate limited - this is valid behavior");
    } else {
      expect(successCount).toBeGreaterThan(0);
    }

    // Rate limiting is expected for rapid requests
    if (rateLimitCount > 0) {
      console.log("Rate limiting detected - this is normal behavior");
    }
  });
});
