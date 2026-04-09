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
exports.updateLeave = exports.deleteLeave = exports.getLeaves = exports.createLeave = void 0;
const leaveService = __importStar(require("../services/doctorLeave.service"));
const async_handler_1 = require("../utils/async-handler");
const api_response_1 = require("../utils/api-response");
exports.createLeave = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const leave = await leaveService.createLeave(req.body);
    return res.status(201).json(new api_response_1.ApiResponse(201, leave, "Doctor leave created"));
});
exports.getLeaves = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const doctorId = Number(req.params.doctorId);
    if (isNaN(doctorId)) {
        return res.status(400).json({
            success: false,
            message: "Invalid doctor id"
        });
    }
    const leaves = await leaveService.getLeaves(doctorId);
    return res.status(200).json(new api_response_1.ApiResponse(200, leaves));
});
exports.deleteLeave = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid leave id"
        });
    }
    await leaveService.deleteLeave(id);
    return res.status(200).json(new api_response_1.ApiResponse(200, null, "Leave deleted"));
});
exports.updateLeave = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    if (isNaN(id)) {
        return res.status(400).json({
            success: false,
            message: "Invalid leave id"
        });
    }
    const updatedLeave = await leaveService.updateLeave(id, req.body);
    return res.status(200).json(new api_response_1.ApiResponse(200, updatedLeave, "Leave updated successfully"));
});
