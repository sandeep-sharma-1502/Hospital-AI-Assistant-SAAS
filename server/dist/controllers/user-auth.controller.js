"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetPassword = exports.sendResetOtp = exports.isAuthenticated = exports.verifyEmail = exports.sendVerifyOtp = exports.logout = exports.login = exports.register = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = __importDefault(require("../config/prisma"));
const nodemailer_1 = __importDefault(require("../config/nodemailer"));
const email_templates_1 = require("../config/email-templates");
const register = async (req, res) => {
    const { name, email, password } = req.body;
    if (!name || !email || !password) {
        return res.json({ success: false, message: "Missing details" });
    }
    try {
        const existingUser = await prisma_1.default.user.findUnique({ where: { email } });
        if (existingUser) {
            return res.json({ success: false, message: "User already exists" });
        }
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        const user = await prisma_1.default.user.create({
            data: { name, email, password: hashedPassword },
        });
        const token = jsonwebtoken_1.default.sign({ id: user.id }, process.env.JWT_SECRET, {
            expiresIn: "7d",
        });
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        // Sending welcome email
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: email,
            subject: "Welcome to Hospital AI",
            text: `Welcome to Hospital AI System. Your account has been created with email id: ${email}`,
        };
        await nodemailer_1.default.sendMail(mailOptions);
        return res.json({ success: true });
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.register = register;
const OTP_EXPIRY_MS = 30 * 60 * 1000; // 30 minutes
const login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.json({
            success: false,
            message: "Email and Password are required",
        });
    }
    try {
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.json({ success: false, message: "Invalid Email" });
        }
        const isMatch = await bcrypt_1.default.compare(password, user.password);
        if (!isMatch) {
            return res.json({ success: false, message: "Invalid Password" });
        }
        const token = jsonwebtoken_1.default.sign({ id: user.id }, process.env.JWT_SECRET, {
            expiresIn: "7d",
        });
        res.cookie("token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        // ── OTP Logic ──────────────────────────────────────────────────────────
        // Skip OTP entirely if the account is already verified
        if (user.isAccountVerified) {
            return res.json({
                success: true,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    isAccountVerified: true,
                },
            });
        }
        // Check whether an existing OTP is still valid (within 30 min)
        const otpStillValid = user.verifyOtp &&
            user.verifyOtp !== "" &&
            Number(user.verifyOtpExpireAt) > Date.now();
        if (otpStillValid) {
            // Reuse existing OTP — no new email sent
            console.log(`Reusing existing OTP for ${user.email} (still valid)`);
            return res.json({
                success: true,
                message: "OTP already sent. Please check your email.",
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    isAccountVerified: false,
                },
            });
        }
        // Generate & send a fresh OTP (first login or previous OTP expired)
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        await prisma_1.default.user.update({
            where: { id: user.id },
            data: {
                verifyOtp: otp,
                verifyOtpExpireAt: BigInt(Date.now() + OTP_EXPIRY_MS),
            },
        });
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: user.email,
            subject: "Account Verification OTP",
            html: email_templates_1.EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email),
        };
        console.log(`Sending new OTP ${otp} to ${user.email}`);
        await nodemailer_1.default.sendMail(mailOptions);
        return res.json({
            success: true,
            message: "Verification OTP sent to your email",
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                isAccountVerified: false,
            },
        });
        // ───────────────────────────────────────────────────────────────────────
    }
    catch (error) {
        return res.json({ success: false, message: error.message });
    }
};
exports.login = login;
const logout = async (req, res) => {
    try {
        res.clearCookie("token", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        });
        return res.json({ success: true, message: "Logged Out" });
    }
    catch (error) {
        return res.json({ success: false, message: error.message });
    }
};
exports.logout = logout;
// Send Verification OTP to the User's Email
const sendVerifyOtp = async (req, res) => {
    try {
        const { userId } = req.body;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }
        if (user.isAccountVerified) {
            return res.json({ success: false, message: "Account already verified" });
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        await prisma_1.default.user.update({
            where: { id: userId },
            data: {
                verifyOtp: otp,
                verifyOtpExpireAt: BigInt(Date.now() + 24 * 60 * 60 * 1000),
            },
        });
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: user.email,
            subject: "Account Verification OTP",
            html: email_templates_1.EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email),
        };
        console.log(`Sending User OTP ${otp} to ${user.email}`);
        await nodemailer_1.default.sendMail(mailOptions);
        res.json({ success: true, message: "Verification OTP sent to your email" });
    }
    catch (error) {
        console.error("Error sending User OTP:", error);
        res.json({ success: false, message: error.message });
    }
};
exports.sendVerifyOtp = sendVerifyOtp;
// Verify the Email using the OTP
const verifyEmail = async (req, res) => {
    const { userId, otp } = req.body;
    if (!userId || !otp) {
        return res.json({
            success: false,
            message: "Missing details",
        });
    }
    try {
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }
        if (user.verifyOtp === "" || user.verifyOtp !== otp) {
            return res.json({ success: false, message: "Invalid OTP" });
        }
        if (Number(user.verifyOtpExpireAt) < Date.now()) {
            return res.json({ success: false, message: "OTP Expired" });
        }
        await prisma_1.default.user.update({
            where: { id: userId },
            data: {
                isAccountVerified: true,
                verifyOtp: "",
                verifyOtpExpireAt: 0,
            },
        });
        return res.json({ success: true, message: "Email verified successfully" });
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.verifyEmail = verifyEmail;
// Check if user is authenticated
const isAuthenticated = async (req, res) => {
    try {
        const { userId } = req.body;
        const user = await prisma_1.default.user.findUnique({ where: { id: userId } });
        if (!user)
            return res.json({ success: false, message: "User not found" });
        return res.json({
            success: true,
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                isAccountVerified: user.isAccountVerified
            }
        });
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.isAuthenticated = isAuthenticated;
// Send Password Reset OTP
const sendResetOtp = async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.json({
            success: false,
            message: "Email is required",
        });
    }
    try {
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.json({ success: false, message: "User not found" });
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        await prisma_1.default.user.update({
            where: { email },
            data: {
                resetOtp: otp,
                resetOtpExpireAt: BigInt(Date.now() + 15 * 60 * 1000),
            },
        });
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: user.email,
            subject: "Password Reset OTP",
            html: email_templates_1.PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", user.email),
        };
        console.log(`Sending User Password Reset OTP ${otp} to ${user.email}`);
        await nodemailer_1.default.sendMail(mailOptions);
        return res.json({ success: true, message: "OTP sent to your email" });
    }
    catch (error) {
        console.error("Error sending User Reset OTP:", error);
        return res.json({ success: false, message: error.message });
    }
};
exports.sendResetOtp = sendResetOtp;
// Reset User Password
const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
        return res.json({
            success: false,
            message: "Email, OTP, and New Password are required",
        });
    }
    try {
        const user = await prisma_1.default.user.findUnique({ where: { email } });
        if (!user) {
            return res.json({ success: false, message: "User Not Found" });
        }
        if (user.resetOtp === "" || user.resetOtp !== otp) {
            return res.json({ success: false, message: "Invalid OTP" });
        }
        if (Number(user.resetOtpExpireAt) < Date.now()) {
            return res.json({ success: false, message: "OTP Expired" });
        }
        const hashedPassword = await bcrypt_1.default.hash(newPassword, 10);
        await prisma_1.default.user.update({
            where: { email },
            data: {
                password: hashedPassword,
                resetOtp: "",
                resetOtpExpireAt: 0,
            },
        });
        return res.json({
            success: true,
            message: "Password has been reset successfully",
        });
    }
    catch (error) {
        return res.json({ success: false, message: error.message });
    }
};
exports.resetPassword = resetPassword;
