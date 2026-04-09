import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const adminAuth = async (req: Request, res: Response, next: NextFunction) => {
  const { admin_token } = req.cookies;

  if (!admin_token) {
    return res.json({
      success: false,
      message: "Not Authorized. Logged In Again",
    });
  }

  try {
    const tokenDecode = jwt.verify(admin_token, process.env.JWT_SECRET!) as {
      id: number;
      role: string;
    };

    if (tokenDecode.id) {
      // ✅ Set req.admin so controllers can access current admin info
      (req as any).admin = {
        id: tokenDecode.id,
        role: tokenDecode.role
      };
      
      // ✅ Set it in body as some legacy auth controller logic depends on it
      req.body.userId = tokenDecode.id;
    } else {
      return res.json({
        success: false,
        message: "Not Authorized. Logged In Again",
      });
    }

    next();
  } catch (error: any) {
    res.json({ success: false, message: error.message });
  }
};

export default adminAuth;
