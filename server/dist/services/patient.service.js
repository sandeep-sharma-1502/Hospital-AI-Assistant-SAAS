"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.searchPatients = exports.getPatientAppointments = exports.deletePatient = exports.updatePatient = exports.getPatientById = exports.getPatients = exports.createPatient = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
/**
 * Create Patient
 */
const createPatient = async (data) => {
    if (!data.phone || !data.name) {
        throw new Error("Name and phone are required");
    }
    const existing = await prisma_1.default.patient.findUnique({
        where: { phone: data.phone }
    });
    /**
     * If patient already exists → return existing
     */
    if (existing && !existing.deletedAt) {
        return existing;
    }
    const patientCode = `P${Date.now()}`;
    return prisma_1.default.patient.create({
        data: {
            patientCode,
            name: data.name,
            phone: data.phone,
            email: data.email,
            gender: data.gender,
            dateOfBirth: data.dateOfBirth
        }
    });
};
exports.createPatient = createPatient;
/**
 * Get Patients
 */
const getPatients = async (query) => {
    const { phone, name } = query;
    return prisma_1.default.patient.findMany({
        where: {
            deletedAt: null,
            ...(phone && { phone }),
            ...(name && {
                name: {
                    contains: name,
                    mode: "insensitive"
                }
            })
        },
        orderBy: {
            createdAt: "desc"
        }
    });
};
exports.getPatients = getPatients;
/**
 * Get Patient By ID
 */
const getPatientById = async (id) => {
    const patient = await prisma_1.default.patient.findFirst({
        where: {
            id,
            deletedAt: null
        },
        include: {
            appointments: {
                orderBy: {
                    date: "desc"
                }
            }
        }
    });
    if (!patient) {
        throw new Error("Patient not found");
    }
    return patient;
};
exports.getPatientById = getPatientById;
/**
 * Update Patient
 */
const updatePatient = async (id, data) => {
    const patient = await prisma_1.default.patient.findFirst({
        where: {
            id,
            deletedAt: null
        }
    });
    if (!patient) {
        throw new Error("Patient not found");
    }
    return prisma_1.default.patient.update({
        where: { id },
        data
    });
};
exports.updatePatient = updatePatient;
/**
 * Soft Delete Patient
 */
const deletePatient = async (id) => {
    const patient = await prisma_1.default.patient.findUnique({
        where: { id }
    });
    if (!patient) {
        throw new Error("Patient not found");
    }
    return prisma_1.default.patient.update({
        where: { id },
        data: {
            deletedAt: new Date()
        }
    });
};
exports.deletePatient = deletePatient;
/**
 * Patient Appointment History
 */
const getPatientAppointments = async (patientId) => {
    const patient = await prisma_1.default.patient.findUnique({
        where: { id: patientId }
    });
    if (!patient) {
        throw new Error("Patient not found");
    }
    const appointments = await prisma_1.default.appointment.findMany({
        where: {
            patientId,
            deletedAt: null
        },
        include: {
            doctor: {
                select: {
                    id: true,
                    name: true,
                    specialization: true
                }
            }
        },
        orderBy: {
            date: "desc"
        }
    });
    return appointments;
};
exports.getPatientAppointments = getPatientAppointments;
const searchPatients = async (query) => {
    if (!query)
        return [];
    return prisma_1.default.patient.findMany({
        where: {
            OR: [
                {
                    name: {
                        contains: query,
                        mode: "insensitive"
                    }
                },
                {
                    phone: {
                        contains: query
                    }
                }
            ]
        },
        take: 10,
        orderBy: {
            createdAt: "desc"
        }
    });
};
exports.searchPatients = searchPatients;
