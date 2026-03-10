import { GoogleGenAI, Type } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export interface CompositionAnalysis {
  angle: string;
  shotType: string;
  framing: string;
  lighting: string;
  depthOfField: string;
  description: string;
  suggestedPrompts: {
    midjourney: string;
    stableDiffusion: string;
    dalle: string;
    nanobanana: string;
    grok: string;
  };
}

export async function analyzeImage(base64Image: string, mimeType: string): Promise<CompositionAnalysis> {
  const model = "gemini-3.1-flash-lite-preview";
  
  const prompt = `Analyze the camera composition of this image. 
  Identify the following and provide the results in both English and Korean (e.g., "Low Angle (로우 앵글)"):
  1. Camera Angle (e.g., Low Angle, High Angle, Eye Level, Bird's Eye, Worm's Eye)
  2. Shot Type (e.g., Extreme Close-up, Close-up, Medium Shot, Full Shot, Wide Shot, Long Shot)
  3. Framing (e.g., Rule of Thirds, Centered, Symmetrical, Leading Lines, Over-the-shoulder)
  4. Lighting (e.g., Cinematic, Soft, Harsh, Backlit, Golden Hour)
  5. Depth of Field (e.g., Shallow, Deep, Bokeh)
  
  For the "description" field, provide a detailed analysis in both Korean and English.
  
  Then, generate high-quality AI image prompts for Midjourney, Stable Diffusion, DALL-E, Nano Banana (Gemini Image Generation), and Grok (xAI). 
  CRITICAL INSTRUCTION: These prompts must focus EXCLUSIVELY on the technical camera composition (Angle, Shot Type, Framing, Lighting, Depth of Field) identified above. 
  DO NOT include specific subjects, objects, or characters from the original image in the prompts. 
  Instead, use a generic placeholder like "[SUBJECT]" or focus entirely on the technical camera settings and environment keywords so the user can apply this specific composition to any subject they choose. 
  The prompts themselves should be in English only.
  
  Provide the output in JSON format.`;

  const response = await ai.models.generateContent({
    model: model,
    contents: [
      {
        parts: [
          { text: prompt },
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Image.split(",")[1] || base64Image,
            },
          },
        ],
      },
    ],
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          angle: { type: Type.STRING },
          shotType: { type: Type.STRING },
          framing: { type: Type.STRING },
          lighting: { type: Type.STRING },
          depthOfField: { type: Type.STRING },
          description: { type: Type.STRING },
          suggestedPrompts: {
            type: Type.OBJECT,
            properties: {
              midjourney: { type: Type.STRING },
              stableDiffusion: { type: Type.STRING },
              dalle: { type: Type.STRING },
              nanobanana: { type: Type.STRING },
              grok: { type: Type.STRING },
            },
            required: ["midjourney", "stableDiffusion", "dalle", "nanobanana", "grok"],
          },
        },
        required: ["angle", "shotType", "framing", "lighting", "depthOfField", "description", "suggestedPrompts"],
      },
    },
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  
  return JSON.parse(text) as CompositionAnalysis;
}
