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
exports.deleteDoctorBlock = exports.updateDoctorBlock = exports.createDoctorBlock = exports.getDoctorBlocks = void 0;
const doctorBlockService = __importStar(require("../services/doctorBlock.service"));
const async_handler_1 = require("../utils/async-handler");
const api_response_1 = require("../utils/api-response");
exports.getDoctorBlocks = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const doctorId = Number(req.params.doctorId);
    const blocks = await doctorBlockService.getDoctorBlocks(doctorId);
    res.status(200).json(new api_response_1.ApiResponse(200, blocks));
});
exports.createDoctorBlock = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const block = await doctorBlockService.createDoctorBlock(req.body);
    res.status(201).json(new api_response_1.ApiResponse(201, block, "Doctor block created"));
});
exports.updateDoctorBlock = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    const block = await doctorBlockService.updateDoctorBlock(id, req.body);
    res.status(200).json(new api_response_1.ApiResponse(200, block, "Doctor block updated"));
});
exports.deleteDoctorBlock = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    await doctorBlockService.deleteDoctorBlock(id);
    res.status(200).json(new api_response_1.ApiResponse(200, null, "Doctor block deleted"));
});
