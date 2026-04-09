// import { Request, Response } from "express";
// import { asyncHandler } from "../utils/async-handler";
// import * as kms from "../services/kms.service";

// // GET /api/v1/admin/knowledge
// export const getDocuments = asyncHandler(async (_req: Request, res: Response) => {
//     const docs = kms.getAllDocuments();
//     res.json({ success: true, data: docs });
// });

// // POST /api/v1/admin/knowledge/upload
// // Accepts JSON body: { name, category, content }
// // Or file upload (multipart) with text extraction
// export const uploadDocument = asyncHandler(async (req: Request, res: Response) => {
//     const { name, category, content } = req.body;

//     if (!name || !content) {
//         return res.status(400).json({ success: false, message: "name and content are required" });
//     }

//     const doc = kms.addDocument({
//         name,
//         category: category || "custom",
//         content,
//         isActive: true,
//     });

//     res.json({ success: true, data: doc });
// });

// // DELETE /api/v1/admin/knowledge/:id
// export const deleteDocument = asyncHandler(async (req: Request, res: Response) => {
//     const { id } = req.params;
//     try {
//         const deleted = kms.deleteDocument(id);
//         res.json({ success: true, data: deleted });
//     } catch (err: any) {
//         res.status(400).json({ success: false, message: err.message });
//     }
// });

// // POST /api/v1/admin/knowledge/retrieve — test RAG retrieval
// export const testRetrieval = asyncHandler(async (req: Request, res: Response) => {
//     const { query } = req.body;
//     if (!query) return res.status(400).json({ success: false, message: "query required" });
//     const context = kms.retrieveRelevantKnowledge(query);
//     res.json({ success: true, data: { context } });
// });

// controllers/knowledge.controller.ts
import { Request, Response } from 'express';
import { asyncHandler } from '../utils/async-handler';
import { kmsService } from '../services/kms.service';
import multer from 'multer';
// import adminAuth from '../middlewares/admin-auth.middleware';

const upload = multer({ storage: multer.memoryStorage() });

export const uploadDoc = [
    // adminAuth,
    upload.single('pdf'),
    asyncHandler(async (req: Request, res: Response) => {
        const adminId = (req as any).admin?.id;
        const { title = req.file?.originalname } = req.body;

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: 'No PDF file provided',
            });
        }

        if (!adminId) {
            return res.status(401).json({
                success: false,
                message: 'Admin authentication required',
            });
        }

        const result = await kmsService.indexPDF(req.file.buffer, {
            title: title as string,
            adminId,
            fileName: req.file.originalname,
        });

        return res.status(201).json({
            success: true,
            message: `✅ "${title}" indexed successfully!`,
            data: result,
        });
    }),
];

export const listDocs = asyncHandler(async (req: Request, res: Response) => {
    const adminId = (req as any).admin?.id;

    const docs = await kmsService.listAdminDocs(adminId);

    return res.json({
        success: true,
        count: docs.length,
        data: docs,
    });
});


export const deleteDoc = asyncHandler(async (req: Request, res: Response) => {
    const adminId = (req as any).admin?.id;
    const { docId } = req.params;

    const result = await kmsService.deleteAdminDoc(adminId, docId);

    return res.json({
        success: true,
        message: result.message,
    });
});

export const searchDocs = asyncHandler(async (req: Request, res: Response) => {
    const { q } = req.query;

    if (!q) {
        return res.status(400).json({
            success: false,
            message: 'Search query required',
        });
    }

    const results = await kmsService.searchDocs(q as string);

    return res.json({
        success: true,
        count: results.length,
        data: results,
    });
});

// ─── Knowledge Stats ───────────────────────────────────────────────────────
export const getStats = asyncHandler(async (req: Request, res: Response) => {
    const stats = await kmsService.getKnowledgeStats();
    return res.json({ success: true, data: stats });
});