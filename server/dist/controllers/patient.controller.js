"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchPatients = exports.getPatientAppointments = exports.deletePatient = exports.updatePatient = exports.getPatientById = exports.getPatients = exports.createPatient = void 0;
const patientService = __importStar(require("../services/patient.service"));
/**
 * Create Patient
 */
const createPatient = async (req, res) => {
    try {
        const patient = await patientService.createPatient(req.body);
        return res.status(201).json({
            success: true,
            data: patient
        });
    }
    catch (error) {
        console.error("Create patient error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.createPatient = createPatient;
/**
 * Get Patients
 */
const getPatients = async (req, res) => {
    try {
        const patients = await patientService.getPatients(req.query);
        return res.json({
            success: true,
            data: patients
        });
    }
    catch (error) {
        console.error("Get patients error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to fetch patients"
        });
    }
};
exports.getPatients = getPatients;
/**
 * Get Patient By ID
 */
const getPatientById = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient id"
            });
        }
        const patient = await patientService.getPatientById(id);
        return res.json({
            success: true,
            data: patient
        });
    }
    catch (error) {
        console.error("Get patient error:", error);
        return res.status(404).json({
            success: false,
            message: error.message
        });
    }
};
exports.getPatientById = getPatientById;
/**
 * Update Patient
 */
const updatePatient = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient id"
            });
        }
        const patient = await patientService.updatePatient(id, req.body);
        return res.json({
            success: true,
            data: patient
        });
    }
    catch (error) {
        console.error("Update patient error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.updatePatient = updatePatient;
/**
 * Delete Patient (Soft Delete)
 */
const deletePatient = async (req, res) => {
    try {
        const id = Number(req.params.id);
        if (!id) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient id"
            });
        }
        await patientService.deletePatient(id);
        return res.json({
            success: true,
            message: "Patient deleted successfully"
        });
    }
    catch (error) {
        console.error("Delete patient error:", error);
        return res.status(400).json({
            success: false,
            message: error.message
        });
    }
};
exports.deletePatient = deletePatient;
/**
 * Patient Appointment History
 */
const getPatientAppointments = async (req, res) => {
    try {
        const patientId = Number(req.params.id);
        if (!patientId) {
            return res.status(400).json({
                success: false,
                message: "Invalid patient id"
            });
        }
        const appointments = await patientService.getPatientAppointments(patientId);
        return res.json({
            success: true,
            data: appointments
        });
    }
    catch (error) {
        console.error("Patient appointments error:", error);
        return res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.getPatientAppointments = getPatientAppointments;
const searchPatients = async (req, res) => {
    try {
        const q = req.query.q;
        const patients = await patientService.searchPatients(q);
        return res.json({
            success: true,
            data: patients
        });
    }
    catch (error) {
        console.error("Search patients error:", error);
        return res.status(500).json({
            success: false,
            message: "Failed to search patients"
        });
    }
};
exports.searchPatients = searchPatients;
