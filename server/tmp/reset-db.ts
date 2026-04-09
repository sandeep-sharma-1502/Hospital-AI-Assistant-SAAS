import prisma from "../src/config/prisma";

async function clearVectorTable() {
    try {
        console.log("🗑️ Dropping knowledge_chunks table to reset schema...");
        await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS knowledge_chunks;`);
        console.log("✅ Table dropped. It will be recreated with 1536 dimensions on next upload.");
    } catch (err: any) {
        console.error("❌ Failed to drop table:", err.message);
    } finally {
        await prisma.$disconnect();
    }
}

clearVectorTable();
