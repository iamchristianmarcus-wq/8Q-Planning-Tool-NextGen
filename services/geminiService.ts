import { QuarterData } from "../types";

export const analyzeFinancials = async (data: QuarterData[]): Promise<string> => {
  try {
    const response = await fetch("/api/gemini/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ quartersData: data }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (errorData.isMissingKey) {
        throw new Error(
          "Gemini API key is not configured. Please add your free-tier Gemini API key in Settings > Secrets."
        );
      }
      throw new Error(errorData.error || `Server error (${response.status})`);
    }

    const resJson = await response.json();
    return resJson.analysis || "No analysis available.";
  } catch (error: any) {
    console.error("AI Analysis request failed:", error);
    throw new Error(error.message || "Failed to generate AI insights.");
  }
};
