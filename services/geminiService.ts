import { GoogleGenAI, Type, Modality } from "@google/genai";
import { ASSESSMENT_SYSTEM_PROMPT } from '../constants';

// Helper to ensure API Key is present
const getClient = () => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) {
    throw new Error("API Key not found in environment.");
  }
  return new GoogleGenAI({ apiKey });
};

// --- Text Chat with System Instruction ---
export const generateChatResponse = async (
  modelName: string,
  history: { role: string; parts: [{ text: string }] }[],
  newMessage: string,
  systemInstruction: string
): Promise<string> => {
  const ai = getClient();
  const model = ai.models;

  try {
    const response = await model.generateContent({
      model: modelName,
      contents: [
        ...history,
        { role: 'user', parts: [{ text: newMessage }] }
      ],
      config: {
        systemInstruction: systemInstruction,
      }
    });
    return response.text || "No response generated.";
  } catch (error) {
    console.error("Chat Error:", error);
    return "Error generating response. Please try again.";
  }
};

// --- Speech Generation (TTS) ---
export const generateSpeech = async (text: string): Promise<string | null> => {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Charon' }, // A deeper, wiser voice
          },
        },
      },
    });
    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    return base64Audio || null;
  } catch (error) {
    console.error("Speech Gen Error:", error);
    return null;
  }
};

// --- Image Generation ---
export const generateImage = async (prompt: string, isHistoryTheme: boolean = false): Promise<string | null> => {
  const ai = getClient();
  
  // Refine prompt based on theme to mimic LoRA/Style
  const refinedPrompt = isHistoryTheme
    ? `Historical photograph style, sepia tone, gritty realism, War of Resistance era China, 1940s: ${prompt}`
    : `High quality, architectural photography, Jiangmen Diaolou style, cultural heritage, fusion of Chinese and Western architecture: ${prompt}`;

  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image', // Using Flash Image for fast generation
      contents: {
        parts: [{ text: refinedPrompt }],
      },
    });

    for (const part of response.candidates?.[0]?.content?.parts || []) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    return null;
  } catch (error) {
    console.error("Image Gen Error:", error);
    throw error;
  }
};

// --- Video Generation (Veo) ---
export const generateVideo = async (prompt: string): Promise<string | null> => {
  const win = window as any;

  // Initial check: Ensure a key is selected if the environment supports it
  if (win.aistudio) {
      const hasKey = await win.aistudio.hasSelectedApiKey();
      if (!hasKey) {
          await win.aistudio.openSelectKey();
      }
  }

  // Internal function to perform the generation logic
  const performGeneration = async () => {
    // Always create a new client to ensure we pick up the latest API key (from process.env.API_KEY)
    // which might have been updated by the selectKey dialog.
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY }); 

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: `Cinematic shot, realistic video: ${prompt}`,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    // Polling
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000)); // Wait 5s
      operation = await ai.operations.getVideosOperation({ operation: operation });
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (videoUri) {
      // Append key for access
      return `${videoUri}&key=${process.env.API_KEY}`;
    }
    return null;
  };

  try {
    return await performGeneration();
  } catch (error: any) {
    // Handle specific 404 "Requested entity was not found" error
    // This often means the selected project/key doesn't have access or needs to be re-selected.
    const errorString = JSON.stringify(error);
    if (
      errorString.includes("Requested entity was not found") || 
      error.status === 404 || 
      error.code === 404
    ) {
      console.warn("Veo 404 Error detected. Prompting user to re-select API Key...");
      if (win.aistudio) {
        await win.aistudio.openSelectKey();
        // Retry the generation once after re-selection
        return await performGeneration();
      }
    }

    console.error("Video Gen Error:", error);
    throw error;
  }
};

// --- Assessment Generation (JSON) ---
export const generateAssessment = async (topic: string): Promise<any> => {
  const ai = getClient();
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: `Create a cognitive assessment quiz with 3 questions about: ${topic}.`,
      config: {
        systemInstruction: ASSESSMENT_SYSTEM_PROMPT,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.INTEGER },
              question: { type: Type.STRING },
              options: { 
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              correctIndex: { type: Type.INTEGER }
            },
            required: ["id", "question", "options", "correctIndex"]
          }
        }
      }
    });
    
    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Assessment Error:", error);
    return [];
  }
};