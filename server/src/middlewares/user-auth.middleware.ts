import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

const userAuth = async (req: Request, res: Response, next: NextFunction) => {
  const { token } = req.cookies;

  if (!token) {
    return res.json({
      success: false,
      message: "Not Authorized. Logged In Again",
    });
  }

  try {
    const tokenDecode = jwt.verify(token, process.env.JWT_SECRET!) as {
      id: number;
    };

    if (tokenDecode.id) {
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

export default userAuth;
