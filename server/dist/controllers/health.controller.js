"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.healthCheck = void 0;
const health_service_1 = require("../services/health.service");
const healthCheck = async (req, res) => {
    const health = await (0, health_service_1.checkHealth)();
    res.status(200).json({
        success: true,
        data: health
    });
};
exports.healthCheck = healthCheck;
