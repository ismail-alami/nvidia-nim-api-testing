#!/usr/bin/env node

/**
 * Test data generator for NVIDIA NIM API Testing Framework
 * Just generates some additional test data to work with
 */

const fs = require("fs");
const path = require("path");

console.log("Generating test data...\n");

// Generate additional CSV test data
const additionalTestData = `test_id;prompt;category;expected_keywords;edge_case_type;expected_outcome;min_length;max_length
6;Calculate the area of a circle with radius 5;math;area,circle,radius,78.5;success;50;200
7;Write a haiku about programming;creative;haiku,programming,code;success;30;100
8;What is the capital of France?;knowledge;Paris,France,capital;success;20;100
9;Explain quantum computing in simple terms;technical;quantum,computing,qubits;success;100;500
10;Create a recipe for chocolate cake;creative;recipe,cake,chocolate,ingredients;success;200;800
11;Solve this equation: 2x + 5 = 15;math;equation,solve,x=5;success;30;100
12;Tell me a joke about cats;creative;joke,cats,funny;success;50;200
13;What are the benefits of exercise?;health;exercise,benefits,health,fitness;success;100;400
14;How does photosynthesis work?;science;photosynthesis,plants,sunlight,oxygen;success;150;500
15;Describe the process of making coffee;lifestyle;coffee,beans,brew,grind;success;100;300`;

const csvPath = path.join(
  __dirname,
  "..",
  "test-data",
  "csv",
  "extended-test-data.csv"
);
fs.writeFileSync(csvPath, additionalTestData);
console.log("Generated extended test data CSV");

// Generate JSON test fixtures
const testFixtures = {
  sample_requests: {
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
  },
  expected_responses: {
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
  },
};

const fixturesPath = path.join(
  __dirname,
  "..",
  "test-data",
  "fixtures",
  "test-fixtures.json"
);
fs.writeFileSync(fixturesPath, JSON.stringify(testFixtures, null, 2));
console.log("Generated test fixtures JSON");

console.log("\nTest data generation completed!");
