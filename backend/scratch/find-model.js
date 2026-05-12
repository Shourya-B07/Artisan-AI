const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

async function findWorkingModel() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  // Try different combinations
  const tests = [
    { name: "gemini-1.5-flash", version: "v1" },
    { name: "gemini-1.5-flash-latest", version: "v1" },
    { name: "gemini-1.5-flash", version: "v1beta" },
    { name: "gemini-2.0-flash-exp", version: "v1beta" },
    { name: "gemini-pro", version: "v1" },
    { name: "gemini-pro", version: "v1beta" },
  ];
  
  for (const test of tests) {
    try {
      const model = genAI.getGenerativeModel({ model: test.name }, { apiVersion: test.version });
      await model.generateContent("ping");
      console.log(`✅ SUCCESS: ${test.name} on ${test.version}`);
      return;
    } catch (e) {
      console.log(`❌ FAILED: ${test.name} on ${test.version}: ${e.message}`);
    }
  }
}

findWorkingModel();
