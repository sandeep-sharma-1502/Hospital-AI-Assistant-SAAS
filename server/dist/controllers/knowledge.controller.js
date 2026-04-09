"use strict";
// import { Request, Response } from "express";
// import { asyncHandler } from "../utils/async-handler";
// import * as kms from "../services/kms.service";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getStats = exports.searchDocs = exports.deleteDoc = exports.listDocs = exports.uploadDoc = void 0;
const async_handler_1 = require("../utils/async-handler");
const kms_service_1 = require("../services/kms.service");
const multer_1 = __importDefault(require("multer"));
// import adminAuth from '../middlewares/admin-auth.middleware';
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
exports.uploadDoc = [
    // adminAuth,
    upload.single('pdf'),
    (0, async_handler_1.asyncHandler)(async (req, res) => {
        const adminId = req.admin?.id;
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
        const result = await kms_service_1.kmsService.indexPDF(req.file.buffer, {
            title: title,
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
exports.listDocs = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const adminId = req.admin?.id;
    const docs = await kms_service_1.kmsService.listAdminDocs(adminId);
    return res.json({
        success: true,
        count: docs.length,
        data: docs,
    });
});
exports.deleteDoc = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const adminId = req.admin?.id;
    const { docId } = req.params;
    const result = await kms_service_1.kmsService.deleteAdminDoc(adminId, docId);
    return res.json({
        success: true,
        message: result.message,
    });
});
exports.searchDocs = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const { q } = req.query;
    if (!q) {
        return res.status(400).json({
            success: false,
            message: 'Search query required',
        });
    }
    const results = await kms_service_1.kmsService.searchDocs(q);
    return res.json({
        success: true,
        count: results.length,
        data: results,
    });
});
// ─── Knowledge Stats ───────────────────────────────────────────────────────
exports.getStats = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const stats = await kms_service_1.kmsService.getKnowledgeStats();
    return res.json({ success: true, data: stats });
});
