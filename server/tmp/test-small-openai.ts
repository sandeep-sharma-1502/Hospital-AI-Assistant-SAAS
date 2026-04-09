import "dotenv/config";

// Force test environment
process.env.EMBEDDING_PROVIDER = "openai";

import { initPGVector, getActiveTableName } from "../src/config/pgvector";
import { Document } from "@langchain/core/documents";

async function verifyOpenAI() {
    try {
        console.log(`\n===========================================`);
        console.log(`🚀 Testing Small Text Upload - Provider: OPENAI`);
        console.log(`===========================================\n`);
        
        const vectorStore = await initPGVector();
        
        const testDocs = [
            new Document({
                pageContent: "The rapid development of AI has revolutionized medical diagnosis. Doctors can now use AI to identify patterns in X-rays much faster.",
                metadata: { docId: "test_doc_openai_01", title: "AI in Medicine" }
            })
        ];

        console.log(`\n⬆️ Inserting document into table: ${getActiveTableName()}...`);
        await vectorStore.addDocuments(testDocs);
        console.log("✅ SUCCESS: Embedded and saved.");

        console.log("\n🔍 Retrieving via similarity search...");
        const results = await vectorStore.similaritySearch("How does AI help in hospitals?", 1);
        
        if (results.length > 0 && results[0].pageContent.includes("medical diagnosis")) {
            console.log("\n🎉 TEST PASSED: Search result matched perfectly.");
            console.log("-> ", results[0].pageContent);
        } else {
            console.error("\n❌ TEST FAILED: Search result did not match.");
        }
    } catch (err: any) {
        console.error("\n❌ Error:", err.message);
    }
}

verifyOpenAI();
