// Test script to verify Gemini API integration
require("dotenv").config();
const { GoogleGenerativeAI } = require("@google/generative-ai");

async function testGemini() {
  console.log("Testing Gemini API integration...");
  
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    console.error("❌ GEMINI_API_KEY not set in .env file");
    console.log("Please set your API key in the .env file:");
    console.log("GEMINI_API_KEY=your_actual_api_key_here");
    return;
  }

  try {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    
    console.log("✅ Gemini AI client initialized");
    
    // Test a simple prompt
    const prompt = "Hello! Please respond with 'Gemini API is working correctly!'";
    console.log("Sending test prompt...");
    
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();
    
    console.log("✅ Response received:");
    console.log(text);
    
    // Test streaming
    console.log("\nTesting streaming...");
    const streamResult = await model.generateContentStream("Count from 1 to 5, one number per line.");
    
    let streamedText = "";
    for await (const chunk of streamResult.stream) {
      const chunkText = chunk.text();
      streamedText += chunkText;
      process.stdout.write(chunkText);
    }
    
    console.log("\n✅ Streaming test completed");
    console.log("Full streamed response:", streamedText);
    
  } catch (error) {
    console.error("❌ Error testing Gemini API:", error.message);
    
    if (error.message.includes('API_KEY')) {
      console.log("Please check your API key is correct and has the necessary permissions.");
    } else if (error.message.includes('quota')) {
      console.log("API quota exceeded. Please check your usage limits.");
    } else {
      console.log("Full error:", error);
    }
  }
}

testGemini();