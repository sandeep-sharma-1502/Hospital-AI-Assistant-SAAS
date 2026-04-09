import "dotenv/config";
import { OpenAIEmbeddings } from "@langchain/openai";

async function testOpenAI() {
    try {
        const apiKey = process.env.OPENAI_API_KEY;
        console.log("OpenAI API Key present:", !!apiKey);
        if (!apiKey) return;

        const embeddings = new OpenAIEmbeddings({
            openAIApiKey: apiKey,
            modelName: "text-embedding-3-small" // or "text-embedding-ada-002"
        });

        const text = "Hello world";
        console.log(`Embedding text with OpenAI: "${text}"`);
        const res = await embeddings.embedQuery(text);
        
        console.log("Vector length:", res.length);
        if (res.length > 0) {
            console.log("SUCCESS: OpenAI embeddings working");
        }
    } catch (err: any) {
        console.error("OpenAI embedding check failed:", err.message);
    }
}

testOpenAI();
