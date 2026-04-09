import "dotenv/config";
import { initPGVector } from "../src/config/pgvector";
import { Document } from "@langchain/core/documents";

async function verifyRAG() {
    try {
        console.log("🚀 Testing OpenAI RAG indexing...");
        const vectorStore = await initPGVector();
        
        const testDocs = [
            new Document({
                pageContent: "The capital of France is Paris. It is known for the Eiffel Tower.",
                metadata: { docId: "verify_001", title: "Test Doc" }
            })
        ];

        console.log("⬆️ Adding test document to PostgreSQL...");
        await vectorStore.addDocuments(testDocs);
        console.log("✅ SUCCESS: Document indexed in knowledge_chunks table.");

        console.log("🔍 Testing similarity search...");
        const results = await vectorStore.similaritySearch("What is the capital of France?", 1);
        console.log("Search result:", results[0].pageContent);
        
        if (results[0].pageContent.includes("Paris")) {
            console.log("🎉 VERIFIED: RAG retrieval is working!");
        } else {
            console.error("❌ Search result did not match expected content.");
        }

    } catch (err: any) {
        console.error("❌ RAG verification failed:", err.message);
    }
}

verifyRAG();
