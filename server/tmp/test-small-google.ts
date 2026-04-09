import "dotenv/config";

// Force test environment
process.env.EMBEDDING_PROVIDER = "google";

import { initPGVector, getActiveTableName } from "../src/config/pgvector";
import { Document } from "@langchain/core/documents";

async function verifyGoogle() {
    try {
        console.log(`\n===========================================`);
        console.log(`🚀 Testing Small Text Upload - Provider: GOOGLE`);
        console.log(`===========================================\n`);
        
        const vectorStore = await initPGVector();
        
        const testDocs = [
            new Document({
                pageContent: "Telemedicine software enables patients to consult doctors remotely. It uses secure video conferencing and digital prescriptions.",
                metadata: { docId: "test_doc_google_01", title: "Telemedicine Guide" }
            })
        ];

        console.log(`\n⬆️ Inserting document into table: ${getActiveTableName()}...`);
        await vectorStore.addDocuments(testDocs);
        console.log("✅ SUCCESS: Embedded and saved.");

        console.log("\n🔍 Retrieving via similarity search...");
        const results = await vectorStore.similaritySearch("Can patients see doctors from home?", 1);
        
        if (results.length > 0 && results[0].pageContent.includes("remotely")) {
            console.log("\n🎉 TEST PASSED: Search result matched perfectly.");
            console.log("-> ", results[0].pageContent);
            process.exit(0);
        } else {
            console.error("\n❌ TEST FAILED: Search result did not match.");
            console.log("Got instead:", results[0]?.pageContent || "Nothing");
            process.exit(1);
        }
    } catch (err: any) {
        console.error("\n❌ Error:", err.message);
        process.exit(1);
    }
}

verifyGoogle();
