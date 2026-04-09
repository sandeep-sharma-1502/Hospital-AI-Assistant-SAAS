"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isAuthenticated = exports.resetPassword = exports.sendResetOtp = exports.verifyEmail = exports.sendVerifyOtp = exports.logout = exports.login = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const prisma_1 = __importDefault(require("../config/prisma"));
const nodemailer_1 = __importDefault(require("../config/nodemailer"));
const email_templates_1 = require("../config/email-templates");
const login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        return res.json({
            success: false,
            message: "Email and Password are required",
        });
    }
    try {
        const admin = await prisma_1.default.adminUser.findUnique({ where: { email } });
        if (!admin) {
            return res.json({ success: false, message: "Invalid Email" });
        }
        if (!admin.isActive) {
            return res.json({ success: false, message: "Account disabled" });
        }
        const isMatch = await bcrypt_1.default.compare(password, admin.passwordHash);
        if (!isMatch) {
            return res.json({ success: false, message: "Invalid Password" });
        }
        const token = jsonwebtoken_1.default.sign({ id: admin.id, role: admin.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
        res.cookie("admin_token", token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
            maxAge: 7 * 24 * 60 * 60 * 1000,
        });
        // -------- Mandatory Login OTP (2FA) --------
        // Always mark as unverified for this login session
        await prisma_1.default.adminUser.update({
            where: { id: admin.id },
            data: { emailVerified: false }
        });
        let currentOtp = admin.verifyOtp;
        const isOtpValid = currentOtp && Number(admin.verifyOtpExpireAt) > Date.now();
        if (!isOtpValid) {
            // Generate and send new OTP
            currentOtp = String(Math.floor(100000 + Math.random() * 900000));
            await prisma_1.default.adminUser.update({
                where: { id: admin.id },
                data: {
                    verifyOtp: currentOtp,
                    verifyOtpExpireAt: BigInt(Date.now() + 15 * 60 * 1000), // 15 Minutes for 2FA
                },
            });
            const mailOptions = {
                from: process.env.SENDER_EMAIL,
                to: admin.email,
                subject: "Admin Login Verification OTP",
                html: email_templates_1.EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", currentOtp).replace("{{email}}", admin.email),
            };
            console.log(`Sending Mandatory Admin OTP ${currentOtp} to ${admin.email}`);
            await nodemailer_1.default.sendMail(mailOptions);
        }
        else {
            console.log(`Reusing valid Admin OTP ${currentOtp} for ${admin.email}`);
        }
        return res.json({
            success: true,
            message: isOtpValid ? "Valid OTP already sent" : "Verification OTP sent to your email",
            user: {
                id: admin.id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                isAccountVerified: false, // Mandatory verification
            },
        });
    }
    catch (error) {
        console.error("Login Error:", error);
        return res.json({ success: false, message: error.message });
    }
};
exports.login = login;
const logout = async (req, res) => {
    try {
        res.clearCookie("admin_token", {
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
// Send Verification OTP to the Admin's Email
const sendVerifyOtp = async (req, res) => {
    try {
        const { userId } = req.body; // Set by middleware
        const admin = await prisma_1.default.adminUser.findUnique({ where: { id: userId } });
        if (!admin) {
            return res.json({ success: false, message: "Admin not found" });
        }
        if (admin.emailVerified) {
            return res.json({ success: false, message: "Account already verified" });
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        await prisma_1.default.adminUser.update({
            where: { id: userId },
            data: {
                verifyOtp: otp,
                verifyOtpExpireAt: BigInt(Date.now() + 15 * 60 * 1000), // 15 Min
            },
        });
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: admin.email,
            subject: "Admin Account Verification OTP",
            html: email_templates_1.EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", admin.email),
        };
        console.log(`Sending Admin OTP ${otp} to ${admin.email}`);
        await nodemailer_1.default.sendMail(mailOptions);
        res.json({ success: true, message: "Verification OTP sent to your email" });
    }
    catch (error) {
        console.error("Error sending Admin OTP:", error);
        res.json({ success: false, message: error.message });
    }
};
exports.sendVerifyOtp = sendVerifyOtp;
// Verify the Admin Email using the OTP
const verifyEmail = async (req, res) => {
    const { userId, otp } = req.body;
    if (!userId || !otp) {
        return res.json({
            success: false,
            message: "Missing details",
        });
    }
    try {
        const admin = await prisma_1.default.adminUser.findUnique({ where: { id: userId } });
        if (!admin) {
            return res.json({ success: false, message: "Admin not found" });
        }
        if (admin.verifyOtp === "" || admin.verifyOtp !== otp) {
            return res.json({ success: false, message: "Invalid OTP" });
        }
        if (Number(admin.verifyOtpExpireAt) < Date.now()) {
            return res.json({ success: false, message: "OTP Expired" });
        }
        await prisma_1.default.adminUser.update({
            where: { id: userId },
            data: {
                emailVerified: true,
                emailVerifiedAt: new Date(),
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
// Send Password Reset OTP for Admin
const sendResetOtp = async (req, res) => {
    const { email } = req.body;
    if (!email) {
        return res.json({
            success: false,
            message: "Email is required",
        });
    }
    try {
        const admin = await prisma_1.default.adminUser.findUnique({ where: { email } });
        if (!admin) {
            return res.json({ success: false, message: "Admin not found" });
        }
        const otp = String(Math.floor(100000 + Math.random() * 900000));
        await prisma_1.default.adminUser.update({
            where: { email },
            data: {
                resetOtp: otp,
                resetOtpExpireAt: BigInt(Date.now() + 15 * 60 * 1000),
            },
        });
        const mailOptions = {
            from: process.env.SENDER_EMAIL,
            to: admin.email,
            subject: "Admin Password Reset OTP",
            html: email_templates_1.PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace("{{email}}", admin.email),
        };
        console.log(`Sending Admin Password Reset OTP ${otp} to ${admin.email}`);
        await nodemailer_1.default.sendMail(mailOptions);
        return res.json({ success: true, message: "OTP sent to your email" });
    }
    catch (error) {
        console.error("Error sending Admin Reset OTP:", error);
        return res.json({ success: false, message: error.message });
    }
};
exports.sendResetOtp = sendResetOtp;
// Reset Admin Password
const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;
    if (!email || !otp || !newPassword) {
        return res.json({
            success: false,
            message: "Email, OTP, and New Password are required",
        });
    }
    try {
        const admin = await prisma_1.default.adminUser.findUnique({ where: { email } });
        if (!admin) {
            return res.json({ success: false, message: "Admin Not Found" });
        }
        if (admin.resetOtp === "" || admin.resetOtp !== otp) {
            return res.json({ success: false, message: "Invalid OTP" });
        }
        if (Number(admin.resetOtpExpireAt) < Date.now()) {
            return res.json({ success: false, message: "OTP Expired" });
        }
        const hashedPassword = await bcrypt_1.default.hash(newPassword, 10);
        await prisma_1.default.adminUser.update({
            where: { email },
            data: {
                passwordHash: hashedPassword,
                resetOtp: "",
                resetOtpExpireAt: 0,
                passwordChangedAt: new Date(),
            },
        });
        return res.json({
            success: true,
            message: "Admin password has been reset successfully",
        });
    }
    catch (error) {
        return res.json({ success: false, message: error.message });
    }
};
exports.resetPassword = resetPassword;
// Check if admin is authenticated
const isAuthenticated = async (req, res) => {
    try {
        const { userId } = req.body;
        const admin = await prisma_1.default.adminUser.findUnique({ where: { id: userId } });
        if (!admin)
            return res.json({ success: false, message: "Admin not found" });
        return res.json({
            success: true,
            user: {
                id: admin.id,
                name: admin.name,
                email: admin.email,
                role: admin.role,
                isAccountVerified: admin.emailVerified
            }
        });
    }
    catch (error) {
        res.json({ success: false, message: error.message });
    }
};
exports.isAuthenticated = isAuthenticated;
