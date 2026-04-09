import { Request, Response } from "express";
import prisma from "../config/prisma";

export const getUserData = async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        name: true,
        isAccountVerified: true,
      },
    });

    if (!user) {
      return res.json({ success: false, message: "User Not Found" });
    }

    res.json({
      success: true,
      userData: user,
    });
  } catch (error: any) {
    res.json({ success: false, message: error.message });
  }
};
