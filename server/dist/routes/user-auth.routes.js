"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const user_auth_controller_1 = require("../controllers/user-auth.controller");
const user_auth_middleware_1 = __importDefault(require("../middlewares/user-auth.middleware"));
const authRouter = express_1.default.Router();
authRouter.post("/register", user_auth_controller_1.register);
authRouter.post("/login", user_auth_controller_1.login);
authRouter.post("/logout", user_auth_controller_1.logout);
authRouter.post("/send-verify-otp", user_auth_middleware_1.default, user_auth_controller_1.sendVerifyOtp);
authRouter.post("/verify-account", user_auth_middleware_1.default, user_auth_controller_1.verifyEmail);
authRouter.get("/is-auth", user_auth_middleware_1.default, user_auth_controller_1.isAuthenticated);
authRouter.post("/send-reset-otp", user_auth_controller_1.sendResetOtp);
authRouter.post("/reset-password", user_auth_controller_1.resetPassword);
exports.default = authRouter;
