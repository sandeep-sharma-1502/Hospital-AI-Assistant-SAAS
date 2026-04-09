"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.endSession = exports.addLog = exports.startSession = exports.getSessionById = exports.getSessions = void 0;
const sessionService = __importStar(require("../services/session.service"));
const async_handler_1 = require("../utils/async-handler");
// GET /api/v1/sessions
exports.getSessions = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const data = await sessionService.getSessions(req.query);
    res.json({ success: true, data });
});
// GET /api/v1/sessions/:id
exports.getSessionById = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const session = await sessionService.getSessionById(req.params.id);
    res.json({ success: true, data: session });
});
// POST /api/v1/sessions/start
exports.startSession = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const session = await sessionService.startSession(req.body);
    res.json({ success: true, data: session });
});
// POST /api/v1/sessions/log
exports.addLog = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const log = await sessionService.addLog(req.body);
    res.json({ success: true, data: log });
});
// POST /api/v1/sessions/end
exports.endSession = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const session = await sessionService.endSession(req.body.sessionId);
    res.json({ success: true, data: session });
});
