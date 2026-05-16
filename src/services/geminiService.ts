import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export async function getRecommendations(userProfile: any, history: any[], items: any[]) {
  try {
    const prompt = `
      You are a sophisticated AI Recommendation Engine built with Deep Neural Networks (simulated via Gemini).
      Analyze the following user data and available items to provide personalized recommendations.

      User Profile: ${JSON.stringify(userProfile)}
      User History: ${JSON.stringify(history)}
      Available Items: ${JSON.stringify(items)}

      Task:
      1. Analyze patterns in user behavior (clicks, ratings, views).
      2. Match user interests with item categories and tags.
      3. For each recommended item, provide a "confidenceScore" (0-100) and a "reason".
    `;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              itemId: { type: Type.STRING },
              confidenceScore: { type: Type.NUMBER },
              reason: { type: Type.STRING },
            },
            required: ["itemId", "confidenceScore", "reason"]
          }
        }
      }
    });

    const text = response.text;
    if (!text) {
      console.warn("Gemini returned empty text.");
      return [];
    }

    try {
      return JSON.parse(text);
    } catch (e) {
      console.error("JSON Parse Error on Gemini Response:", text);
      return [];
    }
  } catch (error: any) {
    console.error("Gemini Recommendation Error:", error);
    
    // Check for common permission/quota errors
    const errorMessage = error.message || "";
    if (errorMessage.includes("PERMISSION_DENIED")) {
      throw new Error("AI_PERMISSION_DENIED");
    }
    if (errorMessage.includes("RESOURCE_EXHAUSTED")) {
      throw new Error("AI_QUOTA_EXCEEDED");
    }
    
    return [];
  }
}
