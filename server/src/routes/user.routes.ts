import express from "express";
import userAuth from "../middlewares/user-auth.middleware";
import { getUserData } from "../controllers/user.controller";

const userRouter = express.Router();

userRouter.get("/data", userAuth, getUserData);

export default userRouter;
