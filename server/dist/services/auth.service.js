"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.login = login;
const prisma_1 = __importDefault(require("../config/prisma"));
const password_1 = require("../utils/password");
const jwt_1 = require("../utils/jwt");
const api_error_1 = require("../utils/api-error");
async function login(email, password) {
    const user = await prisma_1.default.adminUser.findUnique({
        where: { email }
    });
    if (!user) {
        throw new api_error_1.ApiError(401, "Invalid credentials");
    }
    if (!user.isActive) {
        throw new api_error_1.ApiError(403, "Account disabled");
    }
    if (user.lockedUntil && user.lockedUntil > new Date()) {
        throw new api_error_1.ApiError(403, "Account locked");
    }
    const validPassword = await (0, password_1.comparePassword)(password, user.passwordHash);
    if (!validPassword) {
        throw new api_error_1.ApiError(401, "Invalid credentials");
    }
    const token = (0, jwt_1.signAccessToken)({
        userId: user.id,
        role: user.role
    });
    await prisma_1.default.adminUser.update({
        where: { id: user.id },
        data: {
            lastLoginAt: new Date()
        }
    });
    return {
        token,
        user
    };
}
