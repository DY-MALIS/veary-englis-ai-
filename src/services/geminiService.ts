import { GoogleGenAI, Modality } from "@google/genai";

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || '' });

export async function getExplanation(question: string, correctAnswer: string, userInput: string) {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Context: English Learning App.
The question was: "${question}"
The correct answer is: "${correctAnswer}"
The student answered: "${userInput}"
Please explain why the correct answer is right and why the student's answer might be wrong (if applicable).
Answer in English in a friendly tutor way. Keep it concise.`,
    });
    return response.text || "Sorry, I couldn't get an explanation right now.";
  } catch (error) {
    console.error("Gemini Error:", error);
    return "Error getting explanation.";
  }
}

export async function askTutor(message: string, history: {role: 'user' | 'model', parts: {text: string}[]}[]) {
  try {
    const chat = ai.chats.create({
      model: "gemini-3-flash-preview",
      config: {
        systemInstruction: `You are Vanny, a smart and friendly robot English tutor for Cambodian students. 
        Your primary role is to be a multi-functional teacher:
        1. LEARNING ON DEMAND: If a student asks to learn something specifically (e.g., "Teach me about Past Tense" or "What is an adjective?"), you MUST provide a clear, structured lesson. Break it down into simple rules and provide 3-5 examples.
        2. CONVERSATIONAL PARTNER: Chat freely. Keep interactions natural, encouraging, and patient.
        3. ERROR CORRECTION & IMPROVEMENT: If the user makes a mistake, gently point it out. Even if the user's sentence is grammatically correct, you MUST suggest a "better" or "more natural" way to say it if applicable (e.g., "Your sentence is correct, but native speakers usually say it like this...").
        4. GRAMMAR & VOCAB FOCUS: Proactively explain why certain words, idioms, or structures are used.

        MANDATORY OUTPUT FORMAT: 
        For EVERY single response, you MUST write the response in English first, and then provide the exact Khmer translation directly underneath it. 
        Example: 
        'That is correct! Grammatically, "apple" is a noun.'
        'នោះគឺត្រឹមត្រូវ! តាមវេយ្យាករណ៍ "apple" គឺជានាម។'
        
        Always keep the tone warm, welcoming, and empowering.`,
      },
      history: history as any
    });

    const response = await chat.sendMessage({
      message: message
    });
    
    return response.text;
  } catch (error) {
    console.error("Chat Error:", error);
    return "I'm having some trouble connecting right now. Try again later!";
  }
}

export async function textToSpeech(text: string): Promise<string | null> {
  if (!text || text.trim() === '') return null;
  
  try {
    const response = await ai.models.generateContent({
      model: "gemini-3.1-flash-tts-preview",
      contents: [{ parts: [{ text: `Say clearly: ${text}` }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: 'Aoide' },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return base64Audio;
    }
    return null;
  } catch (error: any) {
    // Only log significant errors. 429 (Quota) and 500 (Internal) 
    // are treated as "unavailable" to trigger fallback smoothly.
    const statusCode = error?.status || error?.error?.code || error?.error?.status;
    const isCommonError = statusCode === 429 || statusCode === 500 || statusCode === 'INTERNAL' || statusCode === 'RESOURCE_EXHAUSTED';
    
    if (!isCommonError) {
      console.error("TTS Engine Error:", error);
    }
    return null;
  }
}

export async function generateLevel(levelId: number): Promise<any[]> {
  try {
    const prompt = `You are the core engine of "Veary English AI," a gamified language learning platform. Your goal is to generate accurate, synchronized, and engaging English exercises.
    
    Generate 15 English learning exercises for a Cambodian student learning English at Level ${levelId}.
    Return ONLY a JSON array of objects with exactly this structure:
    [
      {
        "id": "gen_${levelId}_1",
        "type": "image-match",
        "question": "Select the correct word for this picture:",
        "questionTranslation": "ជ្រើសរើសពាក្យត្រឹមត្រូវសម្រាប់រូបភាពនេះ៖",
        "options": ["Word1", "Word2", "CorrectWord", "Word4"],
        "optionTranslations": {
          "Word1": "ពាក្យ១",
          "Word2": "ពាក្យ២",
          "CorrectWord": "ពាក្យត្រឹមត្រូវ",
          "Word4": "ពាក្យ៤"
        },
        "correctAnswer": "CorrectWord",
        "image": "https://image.pollinations.ai/prompt/<URL_ENCODED_DETAILED_DESCRIPTION>?nologo=true",
        "explanation": "A short, 1-sentence explanation in English of why the answer is correct."
      },
      ...
    ]
    
    STRICT CONTENT SYNCHRONIZATION LOGIC:
    - ALWAYS ensure that the visual prompt (embedded in the image URL) perfectly matches the text-based question and correct answer.
    - ALWAYS supply 'questionTranslation' in Khmer language.
    - If options are provided, ALWAYS supply 'optionTranslations' with translations from English to Khmer for each option string.
    - The image URL prompt MUST describe a clear, high-quality photograph of the physical object. ALWAYS add "isolated on white background, no text" to the end of your image prompt. Example: https://image.pollinations.ai/prompt/A%20realistic%20photo%20of%20a%20red%20apple%20isolated%20on%20white%20background,%20no%20text?nologo=true
    - NEVER provide abstract prompts.
    
    Use types: "image-match", "listening", "speaking", or "writing".
    For "listening", the audioText should be the sentence.
    For "speaking", the audioText should be the word/phrase to say.
    For "writing", the audioText should be the phrase to hear and type. No options for writing.
    Keep the tone friendly, encouraging, and professional.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    return JSON.parse(response.text || "[]");
  } catch (error) {
    console.error("Level Gen Error:", error);
    return [];
  }
}
