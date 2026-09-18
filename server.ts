import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "5mb" }));

  // Helper for lazy Gemini client initialization
  const getGeminiClient = () => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set. Please attach or enter your free-tier Gemini API key in Settings > Secrets."
      );
    }
    return new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  };

  // Server-side route for AI financial analysis
  app.post("/api/gemini/analyze", async (req, res) => {
    try {
      const { quartersData } = req.body;
      if (!quartersData || !Array.isArray(quartersData)) {
        return res.status(400).json({ error: "Missing or invalid quartersData" });
      }

      const ai = getGeminiClient();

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

      // Free-tier model: gemini-3.8-flash
      const response = await ai.models.generateContent({
        model: "gemini-3.8-flash",
        contents: prompt,
        config: {
          temperature: 0.7,
          topK: 40,
          topP: 0.95,
        },
      });

      return res.json({ analysis: response.text || "No analysis available." });
    } catch (error: any) {
      console.error("AI Analysis error:", error);
      const isMissingKey = !process.env.GEMINI_API_KEY;
      return res.status(500).json({
        error: error.message || "Failed to generate AI insights",
        isMissingKey,
      });
    }
  });

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  // Vite middleware for development / static serving for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*all", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
