"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const helmet_1 = __importDefault(require("helmet"));
const cors_1 = __importDefault(require("cors"));
const compression_1 = __importDefault(require("compression"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const health_routes_1 = __importDefault(require("./routes/health.routes"));
const doctor_routes_1 = __importDefault(require("./routes/doctor.routes"));
const department_routes_1 = __importDefault(require("./routes/department.routes"));
const slot_routes_1 = __importDefault(require("./routes/slot.routes"));
const auth_routes_1 = __importDefault(require("./routes/auth.routes"));
const schedule_routes_1 = __importDefault(require("./routes/schedule.routes"));
const doctorLeave_routes_1 = __importDefault(require("./routes/doctorLeave.routes"));
const doctorBlock_routes_1 = __importDefault(require("./routes/doctorBlock.routes"));
const appointment_routes_1 = __importDefault(require("./routes/appointment.routes"));
const patient_routes_1 = __importDefault(require("./routes/patient.routes"));
const device_routes_1 = __importDefault(require("./routes/device.routes"));
const notification_routes_1 = __importDefault(require("./routes/notification.routes"));
const payment_routes_1 = __importDefault(require("./routes/payment.routes"));
// src/app.ts
const assistant_routes_1 = __importDefault(require("./routes/assistant.routes"));
const session_routes_1 = __importDefault(require("./routes/session.routes"));
const knowledge_routes_1 = __importDefault(require("./routes/knowledge.routes"));
const analytics_routes_1 = __importDefault(require("./routes/analytics.routes"));
const error_middleware_1 = require("./middlewares/error.middleware");
const bull_board_1 = require("./config/bull-board");
const user_auth_routes_1 = __importDefault(require("./routes/user-auth.routes"));
const user_routes_1 = __importDefault(require("./routes/user.routes"));
const app = (0, express_1.default)();
// CRITICAL: Parse raw body for Razorpay Webhooks BEFORE global express.json()
app.use("/api/v1/payments/razorpay/webhook", express_1.default.raw({ type: "application/json" }), (req, res, next) => {
    if (Buffer.isBuffer(req.body)) {
        ;
        req.rawBody = req.body.toString("utf8");
        req.body = JSON.parse(req.rawBody);
    }
    next();
});
app.use("/api/v1/payments", payment_routes_1.default);
app.use(express_1.default.json());
app.use((0, cookie_parser_1.default)());
app.use((0, helmet_1.default)());
app.use((0, cors_1.default)({
    origin: ["http://localhost:5173", "https://mern-auth-client-seven.vercel.app"],
    credentials: true,
}));
app.use((0, compression_1.default)());
app.get("/", (req, res) => {
    res.send("Hospital AI Backend Running");
});
app.use("/api/v1/health", health_routes_1.default);
app.use("/api/v1/admin/auth", auth_routes_1.default);
app.use("/api/v1/admin/analytics", analytics_routes_1.default);
app.use("/api/v1/admin/doctors", doctor_routes_1.default);
app.use("/api/v1/admin/departments", department_routes_1.default);
app.use("/api/v1/admin/schedules", schedule_routes_1.default);
app.use("/api/v1/admin/doctor-leaves", doctorLeave_routes_1.default);
app.use("/api/v1/patients", patient_routes_1.default);
app.use("/api/v1/devices", device_routes_1.default);
app.use("/api/v1/notifications", notification_routes_1.default);
app.use("/api/v1/admin/doctor-blocks", doctorBlock_routes_1.default);
/**
 * Slots API
 */
app.use("/api/v1/slots", slot_routes_1.default);
app.use("/api/v1/appointments", appointment_routes_1.default);
/**
 * BullMQ dashboard
 */
app.use("/admin/queues", bull_board_1.serverAdapter.getRouter());
app.use("/api/v1/assistant", assistant_routes_1.default);
app.use("/api/v1/sessions", session_routes_1.default);
app.use("/api/v1/admin/knowledge", knowledge_routes_1.default);
// New User Auth Routes
app.use("/api/v1/auth", user_auth_routes_1.default);
app.use("/api/v1/user", user_routes_1.default);
app.use(error_middleware_1.errorHandler);
exports.default = app;
