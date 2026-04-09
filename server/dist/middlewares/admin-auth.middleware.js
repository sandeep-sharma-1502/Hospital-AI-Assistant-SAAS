"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const adminAuth = async (req, res, next) => {
    const { admin_token } = req.cookies;
    if (!admin_token) {
        return res.json({
            success: false,
            message: "Not Authorized. Logged In Again",
        });
    }
    try {
        const tokenDecode = jsonwebtoken_1.default.verify(admin_token, process.env.JWT_SECRET);
        if (tokenDecode.id) {
            // ✅ Set req.admin so controllers can access current admin info
            req.admin = {
                id: tokenDecode.id,
                role: tokenDecode.role
            };
            // ✅ Set it in body as some legacy auth controller logic depends on it
            req.body.userId = tokenDecode.id;
        }
        else {
            return res.json({
                success: false,
                message: "Not Authorized. Logged In Again",
            });
        }
        next();
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.default = adminAuth;
