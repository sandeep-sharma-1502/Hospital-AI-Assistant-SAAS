import "dotenv/config";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

async function testModel(modelName: string, apiKey: string) {
    console.log(`\n--- Testing model: ${modelName} ---`);
    try {
        const embeddings = new GoogleGenerativeAIEmbeddings({
            model: modelName,
            apiKey: apiKey,
        });

        const text = "Hello world";
        console.log(`Embedding text: "${text}"`);
        const res = await embeddings.embedQuery(text);
        
        console.log("Vector length:", res.length);
        if (res.length > 0) {
            console.log("First 3 values:", res.slice(0, 3));
            console.log("✅ SUCCESS");
        } else {
            console.error("❌ FAILED: Vector has 0 dimensions");
        }
    } catch (err: any) {
        console.error(`❌ ERROR for ${modelName}:`, err.message, err.status ? `(Status: ${err.status})` : "");
    }
}

async function runTests() {
    const apiKey = process.env.GOOGLE_API_KEY;
    if (!apiKey) {
        console.error("GOOGLE_API_KEY is missing");
        return;
    }
    await testModel("text-embedding-004", apiKey);
    await testModel("models/text-embedding-004", apiKey);
    await testModel("gemini-embedding-001", apiKey);
    await testModel("embedding-001", apiKey);
}

runTests();
