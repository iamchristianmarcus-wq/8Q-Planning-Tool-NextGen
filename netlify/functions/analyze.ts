import { GoogleGenAI } from "@google/genai";

export default async (req: Request) => {
  // Handle CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, {
      status: 204,
      headers: {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
      },
    });
  }

  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
      },
    });
  }

  try {
    const body = await req.json();
    const { quartersData } = body;

    if (!quartersData || !Array.isArray(quartersData)) {
      return new Response(JSON.stringify({ error: "Missing or invalid quartersData" }), {
        status: 400,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      });
    }

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({
          error: "GEMINI_API_KEY is not set in Netlify environment variables.",
          isMissingKey: true,
        }),
        {
          status: 500,
          headers: {
            "Content-Type": "application/json",
            "Access-Control-Allow-Origin": "*",
          },
        }
      );
    }

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });

    const prompt = `
As a world-class startup financial advisor and Google Cloud architect, analyze this 8-quarter financial plan:

${JSON.stringify(quartersData, null, 2)}

Please provide your analysis in Markdown format using exactly these section headers:

### 💰 Burn Rate & Runway Analysis
Analyze cash flow cycles, identify negative periods, and highlight major financial risk nodes.

### ⚔️ Strategic Allocation Critique
Suggest resource allocation optimizations. Advise on hiring timing and sales/marketing shifts based on project maturity.

### ☁️ Infrastructure Scaling Plan
Provide specific architecture guidance for Google Cloud (e.g. Serverless vs GKE) based on the current phase of the startup.

Keep the tone professional, direct, and actionable for a startup founder.
`;

    const response = await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
      config: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
      },
    });

    return new Response(
      JSON.stringify({ analysis: response.text || "No analysis available." }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  } catch (error: any) {
    console.error("Netlify function AI error:", error);
    return new Response(
      JSON.stringify({
        error: error.message || "Failed to generate AI insights",
      }),
      {
        status: 500,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        },
      }
    );
  }
};
