import prisma from "../src/config/prisma";

async function checkSchema() {
    try {
        const result: any[] = await prisma.$queryRaw`
            SELECT column_name, udt_name, 
                   character_maximum_length, 
                   numeric_precision,
                   -- For vector type, we need to extract the dimension from the typmod
                   atttypmod as dimension_raw
            FROM information_schema.columns 
            JOIN pg_attribute ON attname = column_name 
            JOIN pg_class ON pg_class.oid = attrelid
            WHERE table_name = 'knowledge_chunks' 
              AND column_name = 'embedding';
        `;
        
        console.log("Embedding column info:", JSON.stringify(result, null, 2));

        // Simplified query to just get the vector dimension if possible
        const dimResult: any[] = await prisma.$queryRaw`
            SELECT attname, atttypmod - 4 as dimension
            FROM pg_attribute
            WHERE attrelid = 'knowledge_chunks'::regclass
            AND attname = 'embedding';
        `;
        console.log("Vector dimension check:", JSON.stringify(dimResult, null, 2));

    } catch (err: any) {
        console.error("Schema check failed:", err.message);
    } finally {
        await prisma.$disconnect();
    }
}

checkSchema();
