
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { QuarterData } from "../types";

export const analyzeFinancials = async (data: QuarterData[]): Promise<string> => {
  // Always use process.env.API_KEY directly in the constructor.
  // Creating a new instance right before the call to ensure the latest key is used.
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  const prompt = `
    As a world-class startup financial advisor and Google Cloud architect, analyze this 8-quarter financial plan:
    
    ${JSON.stringify(data, null, 2)}
    
    Please provide your analysis in Markdown format using exactly these section headers:
    
    ### 💰 Burn Rate & Runway Analysis
    Analyze cash flow cycles, identify negative periods, and highlight major financial risk nodes.
    
    ### ⚔️ Strategic Allocation Critique
    Suggest resource allocation optimizations. Advise on hiring timing and sales/marketing shifts based on project maturity.
    
    ### ☁️ Infrastructure Scaling Plan
    Provide specific architecture guidance for Google Cloud (e.g. Serverless vs GKE) based on the current phase of the startup.
    
    Keep the tone professional, direct, and actionable for a startup founder.
  `;

  try {
    // Using gemini-3-pro-preview for complex reasoning tasks.
    // Calling generateContent with the model name and prompt directly.
    const response: GenerateContentResponse = await ai.models.generateContent({
      model: 'gemini-3-pro-preview',
      contents: prompt,
      config: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
      }
    });

    // Accessing the .text property directly as it returns the string output.
    return response.text || "No analysis available.";
  } catch (error) {
    console.error("AI Analysis failed:", error);
    throw new Error("Failed to generate AI insights. Please ensure your API key is correctly configured.");
  }
};
