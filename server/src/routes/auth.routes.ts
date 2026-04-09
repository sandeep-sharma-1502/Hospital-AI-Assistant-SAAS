import { Router } from "express"
import * as authController from "../controllers/auth.controller"
import adminAuth from "../middlewares/admin-auth.middleware"

const router = Router()

router.post("/login", authController.login)
router.post("/logout", authController.logout)
router.post("/send-verify-otp", adminAuth, authController.sendVerifyOtp)
router.post("/verify-account", adminAuth, authController.verifyEmail)
router.post("/send-reset-otp", authController.sendResetOtp)
router.post("/reset-password", authController.resetPassword)
router.get("/is-auth", adminAuth, authController.isAuthenticated)

export default router