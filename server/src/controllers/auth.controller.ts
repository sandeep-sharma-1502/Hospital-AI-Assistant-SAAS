import { Request, Response } from "express";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import prisma from "../config/prisma";
import transporter from "../config/nodemailer";
import {
  EMAIL_VERIFY_TEMPLATE,
  PASSWORD_RESET_TEMPLATE,
} from "../config/email-templates";

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.json({
      success: false,
      message: "Email and Password are required",
    });
  }

  try {
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin) {
      return res.json({ success: false, message: "Invalid Email" });
    }

    if (!admin.isActive) {
      return res.json({ success: false, message: "Account disabled" });
    }

    const isMatch = await bcrypt.compare(password, admin.passwordHash);

    if (!isMatch) {
      return res.json({ success: false, message: "Invalid Password" });
    }

    const token = jwt.sign(
      { id: admin.id, role: admin.role },
      process.env.JWT_SECRET!,
      { expiresIn: "7d" }
    );

    res.cookie("admin_token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // -------- Mandatory Login OTP (2FA) --------

    // Always mark as unverified for this login session
    await prisma.adminUser.update({
      where: { id: admin.id },
      data: { emailVerified: false }
    });

    let currentOtp = admin.verifyOtp;
    const isOtpValid = currentOtp && Number(admin.verifyOtpExpireAt) > Date.now();

    if (!isOtpValid) {
      // Generate and send new OTP
      currentOtp = String(Math.floor(100000 + Math.random() * 900000));
      await prisma.adminUser.update({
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
        html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", currentOtp).replace(
          "{{email}}",
          admin.email
        ),
      };

      console.log(`Sending Mandatory Admin OTP ${currentOtp} to ${admin.email}`);
      await transporter.sendMail(mailOptions);
    } else {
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
  } catch (error: any) {
    console.error("Login Error:", error);
    return res.json({ success: false, message: error.message });
  }
};

export const logout = async (req: Request, res: Response) => {
  try {
    res.clearCookie("admin_token", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    });

    return res.json({ success: true, message: "Logged Out" });
  } catch (error: any) {
    return res.json({ success: false, message: error.message });
  }
};

// Send Verification OTP to the Admin's Email
export const sendVerifyOtp = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body; // Set by middleware

    const admin = await prisma.adminUser.findUnique({ where: { id: userId } });

    if (!admin) {
      return res.json({ success: false, message: "Admin not found" });
    }

    if (admin.emailVerified) {
      return res.json({ success: false, message: "Account already verified" });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));

    await prisma.adminUser.update({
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
      html: EMAIL_VERIFY_TEMPLATE.replace("{{otp}}", otp).replace(
        "{{email}}",
        admin.email
      ),
    };

    console.log(`Sending Admin OTP ${otp} to ${admin.email}`);
    await transporter.sendMail(mailOptions);

    res.json({ success: true, message: "Verification OTP sent to your email" });
  } catch (error: any) {
    console.error("Error sending Admin OTP:", error);
    res.json({ success: false, message: error.message });
  }
};

// Verify the Admin Email using the OTP
export const verifyEmail = async (req: Request, res: Response) => {
  const { userId, otp } = req.body;

  if (!userId || !otp) {
    return res.json({
      success: false,
      message: "Missing details",
    });
  }

  try {
    const admin = await prisma.adminUser.findUnique({ where: { id: userId } });

    if (!admin) {
      return res.json({ success: false, message: "Admin not found" });
    }

    if (admin.verifyOtp === "" || admin.verifyOtp !== otp) {
      return res.json({ success: false, message: "Invalid OTP" });
    }

    if (Number(admin.verifyOtpExpireAt) < Date.now()) {
      return res.json({ success: false, message: "OTP Expired" });
    }

    await prisma.adminUser.update({
      where: { id: userId },
      data: {
        emailVerified: true,
        emailVerifiedAt: new Date(),
        verifyOtp: "",
        verifyOtpExpireAt: 0,
      },
    });

    return res.json({ success: true, message: "Email verified successfully" });
  } catch (error: any) {
    res.json({ success: false, message: error.message });
  }
};

// Send Password Reset OTP for Admin
export const sendResetOtp = async (req: Request, res: Response) => {
  const { email } = req.body;

  if (!email) {
    return res.json({
      success: false,
      message: "Email is required",
    });
  }

  try {
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin) {
      return res.json({ success: false, message: "Admin not found" });
    }

    const otp = String(Math.floor(100000 + Math.random() * 900000));

    await prisma.adminUser.update({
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
      html: PASSWORD_RESET_TEMPLATE.replace("{{otp}}", otp).replace(
        "{{email}}",
        admin.email
      ),
    };

    console.log(`Sending Admin Password Reset OTP ${otp} to ${admin.email}`);
    await transporter.sendMail(mailOptions);

    return res.json({ success: true, message: "OTP sent to your email" });
  } catch (error: any) {
    console.error("Error sending Admin Reset OTP:", error);
    return res.json({ success: false, message: error.message });
  }
};

// Reset Admin Password
export const resetPassword = async (req: Request, res: Response) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return res.json({
      success: false,
      message: "Email, OTP, and New Password are required",
    });
  }

  try {
    const admin = await prisma.adminUser.findUnique({ where: { email } });

    if (!admin) {
      return res.json({ success: false, message: "Admin Not Found" });
    }

    if (admin.resetOtp === "" || admin.resetOtp !== otp) {
      return res.json({ success: false, message: "Invalid OTP" });
    }

    if (Number(admin.resetOtpExpireAt) < Date.now()) {
      return res.json({ success: false, message: "OTP Expired" });
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    await prisma.adminUser.update({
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
  } catch (error: any) {
    return res.json({ success: false, message: error.message });
  }
};

// Check if admin is authenticated
export const isAuthenticated = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;
    const admin = await prisma.adminUser.findUnique({ where: { id: userId } });
    if (!admin) return res.json({ success: false, message: "Admin not found" });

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
  } catch (error: any) {
    res.json({ success: false, message: error.message });
  }
};