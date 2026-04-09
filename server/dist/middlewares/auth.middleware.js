"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminAuth = adminAuth;
const jwt_1 = require("../utils/jwt");
function adminAuth(req, res, next) {
    const header = req.headers.authorization;
    if (!header) {
        return res.status(401).json({
            message: "Unauthorized2"
        });
    }
    const token = header.split(" ")[1];
    try {
        const decoded = (0, jwt_1.verifyAccessToken)(token);
        req.user = decoded;
        next();
    }
    catch (error) {
        return res.status(401).json({
            message: "Invalid token"
        });
    }
}
