import { PGVectorStore } from "@langchain/community/vectorstores/pgvector";
import { OpenAIEmbeddings } from "@langchain/openai";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";


let vectorStore: PGVectorStore | null = null;
let activeTableName = "knowledge_chunks_openai"; // default

export function getActiveTableName() {
    return activeTableName;
}

export async function initPGVector() {
    if (vectorStore) return vectorStore;

    // const provider = process.env.EMBEDDING_PROVIDER || "openai";
    const provider = "google";
    let embeddings;

    if (provider === "google") {
        console.log("⚙️  Using GOOGLE Embeddings (3072-dim)");
        activeTableName = "knowledge_chunks_google";
        embeddings = new GoogleGenerativeAIEmbeddings({
            model: "gemini-embedding-001", // ✅ Working model for this API key
            apiKey: process.env.GOOGLE_API_KEY!,
        });
    } else {
        console.log("⚙️  Using OPENAI Embeddings (1536-dim)");
        activeTableName = "knowledge_chunks_openai";
        embeddings = new OpenAIEmbeddings({
            openAIApiKey: process.env.OPENAI_API_KEY,
            modelName: "text-embedding-3-small",
        });
    }

    vectorStore = await PGVectorStore.initialize(embeddings, {
        postgresConnectionOptions: {
            connectionString: process.env.DIRECT_URL || process.env.DATABASE_URL!,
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