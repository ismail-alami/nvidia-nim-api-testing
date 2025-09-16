const { test, expect } = require("@playwright/test");

// Load environment variables
require("dotenv").config();

const API_KEY = process.env.NVIDIA_API_KEY_DEV;
const BASE_URL = (
  process.env.BASE_URL || "https://integrate.api.nvidia.com/v1"
).replace(/\/$/, "");

test.describe("NVIDIA NIM API - Smoke Tests", () => {
  test.beforeEach(async () => {
    // Verify API key is available
    expect(
      API_KEY,
      "NVIDIA_API_KEY_DEV environment variable is required"
    ).toBeTruthy();
  });

  test("API is accessible and returns models", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/models`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    expect(response.status()).toBe(200);

    const responseData = await response.json();

    // Validate response structure
    expect(responseData).toHaveProperty("data");
    expect(responseData.data).toBeInstanceOf(Array);
    expect(responseData.data.length).toBeGreaterThan(0);

    // Validate model structure
    const model = responseData.data[0];
    expect(model).toHaveProperty("id");
    expect(model).toHaveProperty("object");
    expect(model).toHaveProperty("created");

    console.log(`Found ${responseData.data.length} models`);
    console.log(`First model: ${model.id}`);
  });

  test("Response time is acceptable", async ({ request }) => {
    const startTime = Date.now();

    const response = await request.get(`${BASE_URL}/models`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    const responseTime = Date.now() - startTime;

    expect(response.status()).toBe(200);
    expect(responseTime).toBeLessThan(5000); // 5 seconds max

    console.log(`Response time: ${responseTime}ms`);
  });

  test("Response has correct content type", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/models`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    expect(response.status()).toBe(200);
    expect(response.headers()["content-type"]).toContain("application/json");
  });

  test("Authentication works with valid key", async ({ request }) => {
    const response = await request.get(`${BASE_URL}/models`, {
      headers: {
        Authorization: `Bearer ${API_KEY}`,
        "Content-Type": "application/json",
      },
    });

    expect(response.status()).toBe(200);
  });

  test("Authentication fails with invalid key", async ({ request }) => {
    // Test authentication on a protected endpoint (chat completions)
    const response = await request.post(`${BASE_URL}/chat/completions`, {
      headers: {
        Authorization: "Bearer invalid-key",
        "Content-Type": "application/json",
      },
      data: {
        model: "meta/llama-4-maverick-17b-128e-instruct",
        messages: [{ role: "user", content: "Hello" }],
        max_tokens: 10,
      },
    });

    expect(response.status()).toBe(401);

    const errorData = await response.json();
    // NVIDIA API returns different error format
    expect(errorData).toHaveProperty("detail");
    expect(errorData.detail).toContain("Authentication failed");

    console.log(`Auth error: ${errorData.detail}`);
  });
});
