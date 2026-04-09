"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getUserData = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const getUserData = async (req, res) => {
    try {
        const { userId } = req.body;
        const user = await prisma_1.default.user.findUnique({
            where: { id: userId },
            select: {
                name: true,
                isAccountVerified: true,
            },
        });
        if (!user) {
            return res.json({ success: false, message: "User Not Found" });
        }
        res.json({
            success: true,
            userData: user,
        });
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.getUserData = getUserData;
