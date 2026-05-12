const { GoogleGenerativeAI } = require("@google/generative-ai");
require("dotenv").config();

async function listAllModels() {
  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  try {
    // The listModels method is actually in the GenerativeAI class in some versions, 
    // but in the JS SDK it might be different.
    // Actually, the SDK doesn't always expose listModels easily.
    // Let's use fetch directly to see what's available.
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${process.env.GEMINI_API_KEY}`);
    const data = await response.json();
    console.log(JSON.stringify(data, null, 2));
  } catch (e) {
    console.log(`❌ Failed to list models: ${e.message}`);
  }
}

listAllModels();
