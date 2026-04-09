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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const slotController = __importStar(require("../controllers/slot.controller"));
const admin_auth_middleware_1 = __importDefault(require("../middlewares/admin-auth.middleware"));
const router = (0, express_1.Router)();
/**
 * ----------------------------------------
 * PUBLIC ROUTES
 * ----------------------------------------
 */
/**
 * Get slots for a specific doctor
 * Example:
 * GET /slots?doctorId=5&date=2026-03-15
 */
router.get("/", slotController.getSlots);
/**
 * Get available slots across doctors
 * Example:
 * GET /slots/available?department=cardiology&date=2026-03-15
 */
router.get("/available", slotController.getAvailableSlots);
/**
 * AI Smart Slot Search
 * POST /slots/ai-search
 */
router.post("/ai-search", slotController.aiSlotSearch);
/**
 * ----------------------------------------
 * PROTECTED ROUTES (Require Auth)
 * ----------------------------------------
 */
/**
 * Reserve slot (temporary lock)
 * POST /slots/reserve
 */
router.post("/reserve", admin_auth_middleware_1.default, slotController.reserveSlotController);
/**
 * Release reserved slot manually
 * POST /slots/release
 */
router.post("/release", admin_auth_middleware_1.default, slotController.releaseSlot);
exports.default = router;
