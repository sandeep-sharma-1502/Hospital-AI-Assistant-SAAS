"use strict";
// /**
//  * KMS — Knowledge Management Service
//  *
//  * In-memory hospital knowledge store with structured facts.
//  * Acts as the RAG (Retrieval-Augmented Generation) context for the AI assistant.
//  * Documents can be added dynamically; the AI retrieves relevant chunks per query.
//  */
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.kmsService = void 0;
exports.initKnowledgeBase = initKnowledgeBase;
exports.indexPDF = indexPDF;
exports.retrieveRelevantKnowledge = retrieveRelevantKnowledge;
exports.listAdminDocs = listAdminDocs;
exports.deleteAdminDoc = deleteAdminDoc;
exports.searchDocs = searchDocs;
exports.getKnowledgeStats = getKnowledgeStats;
// export interface KnowledgeDocument {
//     id: string;
//     name: string;
//     category: "general" | "policy" | "emergency" | "departments" | "pricing" | "custom";
//     content: string;
//     createdAt: Date;
//     isActive: boolean;
// }
// // ─── Built-in Hospital Knowledge Base ─────────────────────────────────────────
// const DEFAULT_KNOWLEDGE: KnowledgeDocument[] = [
//     {
//         id: "hospital-info-001",
//         name: "Hospital General Information",
//         category: "general",
//         isActive: true,
//         createdAt: new Date(),
//         content: `
// HOSPITAL NAME: MedFlow Multi-Specialty Hospital
// Location: Banjara Hills, Hyderabad - 500034
// Landmark: Near GVK One Mall
// Phone: +91-40-1234-5678 | Emergency: +91-40-9999-0000
// Email: info@medflow.in | Website: www.medflow.in
// TIMINGS:
// - OPD (Outpatient): Mon-Sat 8:00 AM - 8:00 PM | Sunday: 10:00 AM - 4:00 PM
// - Emergency: 24x7 / 365 days
// - Pharmacy: 24x7
// - Diagnostic Lab: 7:00 AM - 9:00 PM
// - ICU/Trauma: Always Open
// PARKING: Basement parking available (2 hours free for patients)
// CAFETERIA: Ground floor, 7:00 AM to 10:00 PM
//         `.trim()
//     },
//     {
//         id: "departments-001",
//         name: "Hospital Departments",
//         category: "departments",
//         isActive: true,
//         createdAt: new Date(),
//         content: `
// AVAILABLE DEPARTMENTS & SPECIALIZATIONS:
// 1. Cardiology — Heart diseases, ECG, Echo, Angioplasty
// 2. Orthopedics — Bone & joint issues, fractures, joint replacement
// 3. Neurology — Brain/nervous system disorders, stroke, epilepsy
// 4. General Medicine — Fever, infection, diabetes management
// 5. Gynecology & Obstetrics — Pregnancy, women health, PCOS
// 6. Pediatrics — Child health, vaccination, growth monitoring
// 7. ENT — Ear/Nose/Throat issues, hearing loss
// 8. Dermatology — Skin conditions, allergy, hair loss
// 9. Ophthalmology — Eye care, cataract, refractive errors
// 10. Gastroenterology — Stomach issues, liver, IBS, colonoscopy
// 11. Urology — Kidney stones, urinary problems
// 12. Psychiatry — Mental health, anxiety, depression, counseling
// 13. Radiology — X-Ray, MRI, CT Scan, Ultrasound
// 14. Oncology — Cancer diagnosis and treatment
// CONSULTATION FEES: Ranges from ₹300 to ₹1500 depending on doctor seniority
//         `.trim()
//     },
//     {
//         id: "policies-001",
//         name: "Appointment and Booking Policy",
//         category: "policy",
//         isActive: true,
//         createdAt: new Date(),
//         content: `
// APPOINTMENT POLICY:
// - Walk-in available but appointment recommended to avoid waiting
// - Online booking via AI assistant or website
// - You can book only for todays or future dates (not past)
// - Maximum 1 active appointment per doctor per patient at a time
// - Cancellation must be done 2 hours before appointment time
// BOOKING PROCESS (AI Flow):
// 1. Patient tells symptoms or required specialty
// 2. AI shows list of matching doctors
// 3. Patient selects doctor
// 4. AI shows available time slots for chosen date
// 5. Patient confirms slot
// 6. AI books and confirms appointment with details
// SLOT DURATION: 15-30 minutes per patient depending on doctor
// WAITING TIME: Usually 15-30 min after scheduled time during peak hours
// PAYMENT:
// - Consultation fee paid at reception desk or online
// - Accepted: Cash, UPI (Google Pay, PhonePe), Cards, Netbanking
// - Insurance: Most major insurance providers accepted (check at reception)
//         `.trim()
//     },
//     {
//         id: "emergency-001",
//         name: "Emergency Protocols",
//         category: "emergency",
//         isActive: true,
//         createdAt: new Date(),
//         content: `
// EMERGENCY SITUATIONS — IMMEDIATE ACTION REQUIRED:
// For life-threatening emergencies, call 108 (Ambulance) or hospital emergency: +91-40-9999-0000
// EMERGENCY CASES (Do NOT wait for appointment):
// - Chest pain / Suspected heart attack
// - Difficulty breathing / Shortness of breath
// - Stroke symptoms: sudden numbness, confusion, slurred speech
// - Severe bleeding / Deep wounds
// - High fever (>104°F / 40°C) with convulsions
// - Unconsciousness or unresponsive patient
// - Serious accidents / Trauma
// - Snake/Insect bites
// - Poisoning or drug overdose
// - Severe allergic reaction (anaphylaxis)
// BLOOD BANK: Available 24/7 | All blood groups in stock
// ICU BEDS: 40 ICU beds | 10 NICU beds for neonates
// TRAUMA CENTER: Level 2 Trauma certified
// AI ASSISTANT RESPONSE FOR EMERGENCY:
// If patient describes emergency symptoms, the assistant MUST:
// 1. Immediately advise calling 108 or hospital emergency line
// 2. NOT proceed with normal appointment booking flow
// 3. Provide first-aid guidance if appropriate
//         `.trim()
//     },
//     {
//         id: "pricing-001",
//         name: "Diagnostics and Pricing",
//         category: "pricing",
//         isActive: true,
//         createdAt: new Date(),
//         content: `
// DIAGNOSTIC RATES (Approximate - Verify at Reception):
// - Blood CBC: ₹250 | Blood Sugar: ₹80 | Lipid Profile: ₹500
// - Thyroid (T3/T4/TSH): ₹400 | HbA1c: ₹350 | Liver Function: ₹600
// - ECG: ₹200 | Echocardiogram: ₹1500 | Stress Test (TMT): ₹1200
// - Chest X-Ray: ₹350 | Abdominal Ultrasound: ₹700
// - MRI Brain: ₹4500 | MRI Spine: ₹5000 | MRI Knee: ₹4000
// - CT Scan (Plain): ₹2500 | CT with Contrast: ₹3500
// - 2D Echo Heart: ₹1800 | Holter Monitor (24hr): ₹2500
// PACKAGES:
// - Full Body Checkup Basic: ₹2499 (includes 30 tests)
// - Full Body Checkup Pro: ₹4999 (includes 60 tests + ECG + Echo)
// - Diabetes Management Package: ₹1499
// - Heart Health Package: ₹3999
// REPORTS: Digital reports in 4-6 hours | Urgent reports in 2 hours (extra charges)
//         `.trim()
//     }
// ];
// // In-memory store with upload capability
// let knowledgeStore: KnowledgeDocument[] = [...DEFAULT_KNOWLEDGE];
// // ─── Service Functions ─────────────────────────────────────────────────────────
// export const getAllDocuments = () => {
//     return knowledgeStore.filter(d => d.isActive);
// };
// export const getDocumentById = (id: string) => {
//     return knowledgeStore.find(d => d.id === id);
// };
// export const addDocument = (doc: Omit<KnowledgeDocument, "id" | "createdAt">) => {
//     const newDoc: KnowledgeDocument = {
//         ...doc,
//         id: `custom-${Date.now()}`,
//         createdAt: new Date(),
//     };
//     knowledgeStore.push(newDoc);
//     return newDoc;
// };
// export const deleteDocument = (id: string) => {
//     const doc = knowledgeStore.find(d => d.id === id);
//     if (!doc) throw new Error("Document not found");
//     if (id.startsWith("hospital-") || id.startsWith("departments-") || id.startsWith("policies-") || id.startsWith("emergency-") || id.startsWith("pricing-")) {
//         throw new Error("Cannot delete built-in knowledge documents");
//     }
//     knowledgeStore = knowledgeStore.filter(d => d.id !== id);
//     return doc;
// };
// /**
//  * RAG — Retrieve relevant knowledge chunks for a given query.
//  * Simple keyword-based retrieval (no vector embeddings needed for hospital-scale).
//  */
// export const retrieveRelevantKnowledge = (query: string): string => {
//     const q = query.toLowerCase();
//     const relevant: KnowledgeDocument[] = [];
//     // Always include general info
//     const generalDoc = knowledgeStore.find(d => d.id === "hospital-info-001");
//     if (generalDoc) relevant.push(generalDoc);
//     // Keyword matching
//     for (const doc of knowledgeStore) {
//         if (doc.id === "hospital-info-001") continue; // already added
//         const combinedText = (doc.name + " " + doc.content).toLowerCase();
//         const matched =
//             (q.includes("emergency") && doc.category === "emergency") ||
//             (q.includes("urgent") && doc.category === "emergency") ||
//             (q.includes("ambulance") && doc.category === "emergency") ||
//             (q.includes("department") && doc.category === "departments") ||
//             (q.includes("specialist") && doc.category === "departments") ||
//             (q.includes("doctor") && doc.category === "departments") ||
//             (q.includes("appointment") && doc.category === "policy") ||
//             (q.includes("book") && doc.category === "policy") ||
//             (q.includes("cancel") && doc.category === "policy") ||
//             (q.includes("price") && doc.category === "pricing") ||
//             (q.includes("cost") && doc.category === "pricing") ||
//             (q.includes("fee") && doc.category === "pricing") ||
//             (q.includes("test") && doc.category === "pricing") ||
//             (q.includes("lab") && doc.category === "pricing") ||
//             (q.includes("scan") && doc.category === "pricing") ||
//             // Department-specific keywords
//             (q.match(/heart|chest|cardiac|cardiolog/) && combinedText.includes("cardiology")) ||
//             (q.match(/bone|joint|ortho|fracture/) && combinedText.includes("orthopedic")) ||
//             (q.match(/brain|neuro|stroke|epilepsy/) && combinedText.includes("neurology")) ||
//             (q.match(/skin|allerg|hair|derma/) && combinedText.includes("dermatology")) ||
//             (q.match(/eye|vision|ophthal/) && combinedText.includes("ophthalmology")) ||
//             (q.match(/stomach|liver|gastro|digestive/) && combinedText.includes("gastroenterology")) ||
//             (q.match(/kidney|urine|urolog/) && combinedText.includes("urology")) ||
//             (q.match(/mental|psychiatr|depress|anxiety/) && combinedText.includes("psychiatry")) ||
//             (q.match(/child|baby|pediatr/) && combinedText.includes("pediatrics")) ||
//             (q.match(/pregnancy|gynec|women|obstet/) && combinedText.includes("gynecology")) ||
//             (q.match(/ear|nose|throat|ent/) && combinedText.includes("ent")) ||
//             (q.match(/cancer|oncolog/) && combinedText.includes("oncology")) ||
//             (q.match(/timing|hours|open|schedule|when/) != null && doc.category === "general");
//         if (matched && !relevant.includes(doc)) {
//             relevant.push(doc);
//         }
//     }
//     if (relevant.length === 0) {
//         // Return all active docs as fallback
//         return knowledgeStore
//             .filter(d => d.isActive)
//             .map(d => `### ${d.name}\n${d.content}`)
//             .join("\n\n---\n\n");
//     }
//     return relevant
//         .map(d => `### ${d.name}\n${d.content}`)
//         .join("\n\n---\n\n");
// };
// services/kms.service.ts
const prisma_1 = __importDefault(require("../config/prisma")); // ✅ Your config
const pgvector_1 = require("../config/pgvector");
const textsplitters_1 = require("@langchain/textsplitters");
// import { SupabaseVectorStore } from '@langchain/community/vectorstores/supabase';
const pdf_1 = require("@langchain/community/document_loaders/fs/pdf");
// import { createClient } from '@supabase/supabase-js';
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
// const prisma = new PrismaClient();
// Supabase setup
// const supabaseUrl = process.env.SUPABASE_URL!;
// const supabaseKey = process.env.SUPABASE_SERVICE_KEY!;
// const supabase = createClient(supabaseUrl, supabaseKey, {
//     auth: { autoRefreshToken: false, persistSession: false }
// });
// const embeddings = new OpenAIEmbeddings({
//     openAIApiKey: process.env.OPENAI_API_KEY,
// });
const splitter = new textsplitters_1.RecursiveCharacterTextSplitter({
    chunkSize: 1000,
    chunkOverlap: 200,
});
let vectorStore;
// ─── INIT RAG (Call on app startup) ────────────────────────────────────────
async function initKnowledgeBase() {
    try {
        vectorStore = await (0, pgvector_1.initPGVector)();
        console.log("✅ PGVector RAG initialized");
    }
    catch (error) {
        console.error("❌ RAG init failed:", error);
        throw error;
    }
}
// ─── INDEX PDF (Admin uploads) ─────────────────────────────────────────────
async function indexPDF(buffer, { title, adminId, fileName, }) {
    try {
        const tempDir = path_1.default.join(process.cwd(), "temp");
        await promises_1.default.mkdir(tempDir, { recursive: true });
        const tempPath = path_1.default.join(tempDir, `${Date.now()}-${fileName}`);
        await promises_1.default.writeFile(tempPath, buffer);
        const loader = new pdf_1.PDFLoader(tempPath);
        const docs = await loader.load();
        const chunks = await splitter.splitDocuments(docs);
        console.log(`📡 Split into ${chunks.length} chunks`);
        if (chunks.length === 0) {
            throw new Error('❌ Unable to extract any text chunks from the PDF');
        }
        const docId = `doc_${Date.now()}_${Math.random().toString(36).slice(2)}`;
        console.log(`🆔 Generated Document ID: ${docId}`);
        const vectorDocs = chunks.map((chunk, idx) => ({
            ...chunk,
            metadata: {
                ...chunk.metadata,
                docId,
                title,
                adminId,
                page: chunk.metadata?.page || idx + 1,
                source: "admin_pdf",
                uploadedAt: new Date().toISOString(),
            },
        }));
        console.log(`⬆️ Uploading ${vectorDocs.length} vectors to PGVectorStore...`);
        if (!vectorStore) {
            console.error("❌ VectorStore not ready, re-initializing...");
            await initKnowledgeBase();
        }
        await vectorStore.addDocuments(vectorDocs);
        console.log("✅ Vectors successfully stored in PostgreSQL");
        // ✅ Save a proper KnowledgeDoc record
        await prisma_1.default.knowledgeDoc.create({
            data: {
                docId,
                title,
                fileName,
                pagesCount: docs.length,
                chunksCount: chunks.length,
            },
        });
        // ✅ Link this doc to the admin who uploaded it
        await prisma_1.default.adminKnowledge.create({
            data: {
                adminId,
                docId,
            },
        });
        await promises_1.default.unlink(tempPath);
        return {
            success: true,
            docId,
            title,
            chunksCount: chunks.length,
            pagesCount: docs.length,
        };
    }
    catch (error) {
        console.error("❌ PDF indexing failed:", error);
        throw error;
    }
}
// ─── RETRIEVE KNOWLEDGE (Used in assistant) ───────────────────────────────
async function retrieveRelevantKnowledge(query, userId) {
    try {
        if (!vectorStore) {
            throw new Error("Vector store not initialized. Call initKnowledgeBase first.");
        }
        console.log(`🔍 Searching RAG for: "${query}"`);
        // ✅ OPTIONAL: filter by admin/user (if needed later)
        // const filter = userId ? { adminId: userId } : undefined;
        const relevantDocs = await vectorStore.similaritySearch(query, 6);
        if (!relevantDocs || relevantDocs.length === 0) {
            console.log("⚠️ No relevant documents found");
            return "";
        }
        console.log(`📚 Found ${relevantDocs.length} relevant chunks`);
        console.log(relevantDocs);
        // ✅ Clean + safe formatting
        const formattedContext = relevantDocs
            .map((doc, index) => {
            const title = doc.metadata?.title || "Document";
            const page = doc.metadata?.page || "?";
            const content = (doc.pageContent || "").replace(/\s+/g, " ").trim();
            return `📄 [${index + 1}] ${title} (p.${page}):\n${content.slice(0, 400)}...\n`;
        })
            .join("\n---\n");
        return formattedContext;
    }
    catch (error) {
        console.error("❌ RAG retrieval failed:", error);
        return "";
    }
}
// ─── LIST ADMIN'S UPLOADED DOCS ────────────────────────────────────────────
async function listAdminDocs(adminId) {
    try {
        const docs = await prisma_1.default.adminKnowledge.findMany({
            where: { adminId },
            include: {
                doc: {
                    select: {
                        docId: true,
                        title: true,
                        fileName: true,
                        pagesCount: true,
                        chunksCount: true,
                        createdAt: true,
                    },
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
        return docs.map((ak) => ({
            docId: ak.doc.docId,
            title: ak.doc.title,
            fileName: ak.doc.fileName,
            pagesCount: ak.doc.pagesCount,
            chunksCount: ak.doc.chunksCount,
            uploadedAt: ak.createdAt,
        }));
    }
    catch (error) {
        console.error('❌ Failed to list docs:', error);
        return [];
    }
}
// ─── DELETE ADMIN DOC ──────────────────────────────────────────────────────
async function deleteAdminDoc(adminId, docId) {
    try {
        // 1. Verify admin owns this doc
        const ownership = await prisma_1.default.adminKnowledge.findFirst({
            where: { adminId, docId },
        });
        if (!ownership) {
            throw new Error('Unauthorized: Document not found or access denied');
        }
        // 2. Delete the link and the document from Prisma
        // (Cascading delete or manual delete of both models)
        await prisma_1.default.$transaction([
            prisma_1.default.adminKnowledge.delete({
                where: { adminId_docId: { adminId, docId } },
            }),
            prisma_1.default.knowledgeDoc.delete({
                where: { docId },
            }),
        ]);
        // 3. Clear from Vector Database (Raw SQL for performance and reliability)
        // Since LangChain JS PGVectorStore doesn't expose a clean "delete by metadata" method easily,
        // we use raw SQL to target the chunks with this docId in the metadata JSONB.
        try {
            const tableName = (0, pgvector_1.getActiveTableName)();
            await prisma_1.default.$executeRawUnsafe(`DELETE FROM ${tableName} WHERE metadata->>'docId' = $1`, docId);
        }
        catch (vErr) {
            console.warn("⚠️ Vector store cleanup failed (might be old table), skipping...", vErr);
        }
        console.log(`✅ Fully deleted doc and vectors: ${docId}`);
        return { success: true, message: 'Document and vectors deleted successfully' };
    }
    catch (error) {
        console.error('❌ Delete failed:', error);
        throw error;
    }
}
// ─── SEARCH DOCS (For admin dashboard) ────────────────────────────────────
async function searchDocs(query, limit = 10) {
    try {
        const results = await vectorStore.similaritySearch(query, limit);
        return results.map((doc) => ({
            title: doc.metadata?.title,
            page: doc.metadata?.page,
            content: doc.pageContent.slice(0, 200),
            similarity: "high",
        }));
    }
    catch (error) {
        console.error("❌ Search failed:", error);
        return [];
    }
}
// ─── GET KNOWLEDGE STATS (For admin dashboard) ─────────────────────────────
async function getKnowledgeStats() {
    try {
        const totalDocs = await prisma_1.default.adminKnowledge.count();
        const adminCount = await prisma_1.default.adminKnowledge.groupBy({
            by: ['adminId'],
        }).then((r) => r.length);
        const recentDocs = await prisma_1.default.adminKnowledge.findMany({
            take: 5,
            orderBy: { createdAt: 'desc' },
            include: { doc: { select: { title: true } } },
        });
        return {
            totalDocuments: totalDocs,
            uniqueAdmins: adminCount,
            recentUploads: recentDocs.map((d) => ({
                title: d.doc.title,
                uploadedAt: d.createdAt,
            })),
        };
    }
    catch (error) {
        console.error('❌ Stats failed:', error);
        return { totalDocuments: 0, uniqueAdmins: 0, recentUploads: [] };
    }
}
exports.kmsService = {
    initKnowledgeBase,
    indexPDF,
    retrieveRelevantKnowledge,
    listAdminDocs,
    deleteAdminDoc,
    searchDocs,
    getKnowledgeStats,
};
