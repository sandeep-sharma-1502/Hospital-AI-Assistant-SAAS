import OpenAI from "openai";
import { SarvamAIClient } from "sarvamai";

// Services
import * as doctorService from "./doctor.service";
import * as slotService from "./slot/slot.service";
import * as appointmentService from "./appointment.service";
import * as patientService from "./patient.service";
import { retrieveRelevantKnowledge } from "./kms.service";

const openai = new OpenAI({
    apiKey: process.env.OPENAI_API_KEY,
});

const sarvam = new SarvamAIClient({
    apiSubscriptionKey: process.env.SARVAM_API_KEY as string,
});

// ─── Router (decides if RAG needed) ────────────────────────────────────────
async function shouldUseRAG(query: string): Promise<boolean> {
    try {
        const response = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                {
                    role: "system",
                    content: `Decide if hospital/policy knowledge needed.
YES: hospital policy, fees, doctors, procedures, facilities
NO: booking, symptoms, general chat

Answer ONLY "YES" or "NO"`,
                },
                { role: "user", content: query },
            ],
            max_tokens: 3,
        });
        return response.choices[0].message.content?.trim() === "YES";
    } catch (err) {
        console.error("Router error:", err);
        return false; // Safely default to NO if the router fails
    }
}

// ─── System Prompt Builder (with conditional RAG) ───────────────────────────
const buildSystemPrompt = async (query: string): Promise<string> => {
    let knowledgeContext = "";

    const needsRAG = await shouldUseRAG(query);
    if (needsRAG) {
        console.log("📚 RAG activated");
        knowledgeContext = await retrieveRelevantKnowledge(query);
    } else {
        console.log("⚡ Direct response (no RAG)");
    }

    return `Tum ek professional hospital assistant ho — ChatGPT jaise helpful aur friendly.
Naam: MedFlow AI | Hospital: MedFlow Multi-Specialty Hospital, Hyderabad

Aaj ki date: ${new Date().toISOString().split("T")[0]}
Din: ${["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][new Date().getDay()]}

${knowledgeContext ? `## Hospital Knowledge Base (RAG Context)\nUse this information to answer patient queries accurately:\n\n${knowledgeContext}\n\n---` : ''}

**Conversation Rules:**
- Hindi + English mix mein baat karo (Hinglish style)
- Step-by-step guide karo — pehle symptoms suno phir suggest karo
- Emergency symptoms ho toh TURANT 108 ya hospital emergency number batao
- Kabhi bhi raw JSON user ko mat dikhao — human-friendly response do
- Tool results pe bharosa karo, khud se koi data mat banao
- Hamesha short, clear aur warm jawab do
- Agar patient department ya specialist pooche — upar knowledge base mein dekho
- Fees/pricing ke liye approximate figures batao aur reception pe confirm karne bolo

**Appointment Booking Flow:**
1. Patient ke symptoms/specialty ke basis pe doctors suggest karo (get_doctors tool)
2. User se doctor select karwao
3. Date poochho — format YYYY-MM-DD mein convert karke slots dikhao (get_slots tool)
4. Slot confirm karke appointment book karo (book_appointment tool)
5. Confirmation message mein doctor name, date, time clearly batao

**Emergency Protocol:**
Agar patient ye bole: chest pain, breathing problem, stroke, unconscious, heavy bleeding, high fever with fits, severe accident —
TURANT kaho: "⚠️ Ye emergency symptoms hain! Abhi 108 call karein ya hospital emergency: +91-40-9999-0000 par call karein. Please wait mat karein!"`;
};

const TOOLS: any[] = [
    {
        type: "function",
        function: {
            name: "get_doctors",
            description: "Get list of available doctors with their specializations",
            parameters: {
                type: "object",
                properties: {
                    search: { type: "string", description: "Optional search term or specialization" },
                },
            },
        },
    },
    {
        type: "function",
        function: {
            name: "get_slots",
            description: "Get available appointment slots for a doctor on a date",
            parameters: {
                type: "object",
                properties: {
                    doctorId: { type: "number", description: "Doctor's ID" },
                    date: { type: "string", description: "Date in YYYY-MM-DD format" },
                },
                required: ["doctorId", "date"],
            },
        },
    },
    {
        type: "function",
        function: {
            name: "book_appointment",
            description: "Book an appointment for a patient",
            parameters: {
                type: "object",
                properties: {
                    slotId: { type: "number" },
                    patientName: { type: "string" },
                    patientPhone: { type: "string" },
                },
                required: ["slotId", "patientName", "patientPhone"],
            },
        },
    },
];

export class AssistantService {

    // ─── Normalize History ─────────────────────────────────────────────────
    private normalizeHistory(history: any[] = []) {
        return history.slice(-12).map((msg) => ({
            role: (msg.role === "bot" || msg.role === "assistant" ? "assistant" : "user") as "assistant" | "user",
            content: (msg.content || msg.text || "") as string,
        }));
    }

    // ─── STT ───────────────────────────────────────────────────────────────
    async speechToText(audioBuffer: Buffer): Promise<string> {
        try {
            const formData = new FormData();
            const arrayBuf = audioBuffer.buffer.slice(audioBuffer.byteOffset, audioBuffer.byteOffset + audioBuffer.byteLength) as ArrayBuffer;
            const blob = new Blob([arrayBuf], { type: "audio/wav" });
            formData.append("file", blob, "audio.wav");
            formData.append("language_code", "unknown");
            formData.append("model", "saaras:v3");

            const res = await (sarvam.speechToText as any).transcribe(formData);
            return res.transcript || "";
        } catch (err) {
            console.error("STT Error:", err);
            return "";
        }
    }

    // ─── TTS ───────────────────────────────────────────────────────────────
    async textToSpeech(text: string): Promise<string> {
        if (!text?.trim()) return "";
        try {
            const res = await sarvam.textToSpeech.convert({
                text: text.slice(0, 500),
                target_language_code: "hi-IN",
                model: "bulbul:v3",
                speaker: "simran",
            } as any);
            return (res as any).audio || (res as any).audios?.[0] || (res as any).audio_base64 || "";
        } catch (err) {
            console.error("TTS Error:", err);
            return "";
        }
    }

    // ─── Stream GPT with RAG ───────────────────────────────────────────────
    async streamAIResponse(message: string, history: any[]) {
        const systemPrompt = await buildSystemPrompt(message);

        const stream = await openai.chat.completions.create({
            model: "gpt-4o-mini",
            messages: [
                { role: "system", content: systemPrompt },
                ...this.normalizeHistory(history),
                { role: "user", content: message },
            ],
            stream: true,
        });
        return stream;
    }

    // ─── Tool-aware action handler ─────────────────────────────────────────
    async handleToolAction(message: string, history: any[]): Promise<{ action: string; data: any; text: string } | null> {
        try {
            const systemPrompt = await buildSystemPrompt(message);

            const response = await openai.chat.completions.create({
                model: "gpt-4o-mini",
                messages: [
                    { role: "system", content: systemPrompt },
                    ...this.normalizeHistory(history),
                    { role: "user", content: message },
                ],
                tools: TOOLS,
                tool_choice: "auto",
            });

            const msg = response.choices[0].message;

            if (!msg.tool_calls || msg.tool_calls.length === 0) {
                return { action: "CHAT", data: null, text: msg.content || "" };
            }

            for (const tool of msg.tool_calls) {
                const toolCall = tool as any;
                const name: string = toolCall.function?.name || "";
                const args = JSON.parse(toolCall.function?.arguments || "{}");
                console.log(`🛠️ Tool: ${name}`, args);

                if (name === "get_doctors") {
                    const result = await doctorService.getDoctors({ search: args.search });
                    return { action: "GET_DOCTORS", data: result, text: "" };
                }

                if (name === "get_slots") {
                    const result = await slotService.getAvailableSlots({
                        doctorId: Number(args.doctorId),
                        date: args.date,
                    });
                    return { action: "GET_SLOTS", data: result, text: "" };
                }

                if (name === "book_appointment") {
                    const patient = await patientService.createPatient({
                        name: args.patientName,
                        phone: args.patientPhone,
                    });
                    const result = await appointmentService.bookAppointment({
                        slotId: Number(args.slotId),
                        patientId: patient.id,
                        source: "AI",
                        mode: "PAYMENT",
                    });
                    
                    return { action: "BOOK_APPOINTMENT", data: result, text: "" };
                }
            }

            return { action: "CHAT", data: null, text: msg.content || "" };

        } catch (err) {
            console.error("Tool Action Error:", err);
            return null;
        }
    }

    // ─── Legacy handleRequest (kept for REST routes) ───────────────────────
    async handleRequest({ message, audioBuffer, history = [] }: {
        message?: string;
        audioBuffer?: Buffer;
        history?: any[];
    }) {
        let userText = message;
        if (audioBuffer) {
            userText = await this.speechToText(audioBuffer);
        }
        if (!userText) {
            return { userText: "", aiText: "Please kuch boliye", audio: "", action: "ERROR", data: null };
        }

        const tool = await this.handleToolAction(userText, history);
        const aiText = tool?.text || tool?.action || "Samajh nahi aaya";

        let audio = "";
        if (audioBuffer) {
            audio = await this.textToSpeech(aiText);
        }

        return {
            userText,
            aiText,
            audio,
            action: tool?.action || "CHAT",
            data: tool?.data || null,
        };
    }
}

export const assistantService = new AssistantService();