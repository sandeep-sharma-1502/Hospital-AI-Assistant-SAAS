"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const userAuth = async (req, res, next) => {
    const { token } = req.cookies;
    if (!token) {
        return res.json({
            success: false,
            message: "Not Authorized. Logged In Again",
        });
    }
    try {
        const tokenDecode = jsonwebtoken_1.default.verify(token, process.env.JWT_SECRET);
        if (tokenDecode.id) {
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
exports.default = userAuth;
