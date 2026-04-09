"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const admin_auth_middleware_1 = __importDefault(require("../middlewares/admin-auth.middleware"));
const knowledge_controller_1 = require("../controllers/knowledge.controller");
const router = (0, express_1.Router)();
router.use(admin_auth_middleware_1.default);
router.post('/upload', ...knowledge_controller_1.uploadDoc); // ✅ FIXED
router.get('/list', knowledge_controller_1.listDocs);
router.delete('/:docId', knowledge_controller_1.deleteDoc);
router.get('/search', knowledge_controller_1.searchDocs);
router.get('/stats', knowledge_controller_1.getStats);
exports.default = router;
