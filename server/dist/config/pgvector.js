"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getActiveTableName = getActiveTableName;
exports.initPGVector = initPGVector;
const pgvector_1 = require("@langchain/community/vectorstores/pgvector");
const openai_1 = require("@langchain/openai");
const google_genai_1 = require("@langchain/google-genai");
let vectorStore = null;
let activeTableName = "knowledge_chunks_openai"; // default
function getActiveTableName() {
    return activeTableName;
}
async function initPGVector() {
    if (vectorStore)
        return vectorStore;
    // const provider = process.env.EMBEDDING_PROVIDER || "openai";
    const provider = "google";
    let embeddings;
    if (provider === "google") {
        console.log("⚙️  Using GOOGLE Embeddings (3072-dim)");
        activeTableName = "knowledge_chunks_google";
        embeddings = new google_genai_1.GoogleGenerativeAIEmbeddings({
            model: "gemini-embedding-001", // ✅ Working model for this API key
            apiKey: process.env.GOOGLE_API_KEY,
        });
    }
    else {
        console.log("⚙️  Using OPENAI Embeddings (1536-dim)");
        activeTableName = "knowledge_chunks_openai";
        embeddings = new openai_1.OpenAIEmbeddings({
            openAIApiKey: process.env.OPENAI_API_KEY,
            modelName: "text-embedding-3-small",
        });
    }
    vectorStore = await pgvector_1.PGVectorStore.initialize(embeddings, {
        postgresConnectionOptions: {
            connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL,
        },
        tableName: activeTableName,
        columns: {
            idColumnName: "id",
            vectorColumnName: "embedding",
            contentColumnName: "content",
            metadataColumnName: "metadata",
        },
    });
    console.log(`✅ PGVector initialized for table: ${activeTableName}`);
    return vectorStore;
}
