import express from "express"
import helmet from "helmet"
import cors from "cors"
import compression from "compression"
import cookieParser from "cookie-parser"

import healthRoutes from "./routes/health.routes"
import doctorRoutes from "./routes/doctor.routes"
import departmentRoutes from "./routes/department.routes"
import slotRoutes from "./routes/slot.routes"
import authRoutes from "./routes/auth.routes"
import scheduleRoutes from "./routes/schedule.routes"
import doctorLeaveRoutes from "./routes/doctorLeave.routes"
import doctorBlockRoutes from "./routes/doctorBlock.routes"
import appointmentRoutes from "./routes/appointment.routes"
import patientRoutes from "./routes/patient.routes"
import deviceRoutes from "./routes/device.routes"
import notificationRoutes from "./routes/notification.routes"
import paymentRoutes from "./routes/payment.routes"
// src/app.ts
import assistantRoutes from "./routes/assistant.routes";
import sessionRoutes from "./routes/session.routes";
import knowledgeRoutes from "./routes/knowledge.routes";
import analyticsRoutes from "./routes/analytics.routes";

import { errorHandler } from "./middlewares/error.middleware"
import { serverAdapter } from "./config/bull-board"
import userAuthRoutes from "./routes/user-auth.routes"
import userRoutes from "./routes/user.routes"

const app = express()

// CRITICAL: Parse raw body for Razorpay Webhooks BEFORE global express.json()
app.use("/api/v1/payments/razorpay/webhook", express.raw({ type: "application/json" }), (req, res, next) => {
  if (Buffer.isBuffer(req.body)) {
    ; (req as any).rawBody = req.body.toString("utf8")
    req.body = JSON.parse((req as any).rawBody)
  }
  next()
})

app.use("/api/v1/payments", paymentRoutes)

app.use(express.json())
app.use(cookieParser())
app.use(helmet())
app.use(
  cors({
    origin: ["http://localhost:5173", "https://mern-auth-client-seven.vercel.app"],
    credentials: true,
  })
)
app.use(compression())

app.get("/", (req, res) => {
  res.send("Hospital AI Backend Running")
})

app.use("/api/v1/health", healthRoutes)
app.use("/api/v1/admin/auth", authRoutes)
app.use("/api/v1/admin/analytics", analyticsRoutes)

app.use("/api/v1/admin/doctors", doctorRoutes)
app.use("/api/v1/admin/departments", departmentRoutes)
app.use("/api/v1/admin/schedules", scheduleRoutes)
app.use("/api/v1/admin/doctor-leaves", doctorLeaveRoutes)
app.use("/api/v1/patients", patientRoutes)
app.use("/api/v1/devices", deviceRoutes)
app.use("/api/v1/notifications", notificationRoutes)


app.use("/api/v1/admin/doctor-blocks", doctorBlockRoutes)

/**
 * Slots API
 */
app.use("/api/v1/slots", slotRoutes)
app.use("/api/v1/appointments", appointmentRoutes)

/**
 * BullMQ dashboard
 */
app.use("/admin/queues", serverAdapter.getRouter())


app.use("/api/v1/assistant", assistantRoutes);
app.use("/api/v1/sessions", sessionRoutes);
app.use("/api/v1/admin/knowledge", knowledgeRoutes);

// New User Auth Routes
app.use("/api/v1/auth", userAuthRoutes);
app.use("/api/v1/user", userRoutes);



app.use(errorHandler)

export default app