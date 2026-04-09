"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getDoctorCalendar = exports.deleteDoctor = exports.updateDoctor = exports.createDoctor = exports.getDoctorById = exports.getDoctors = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const getDoctors = async (query) => {
    const { departmentId, search } = query;
    return prisma_1.default.doctor.findMany({
        where: {
            isActive: true,
            deletedAt: null,
            ...(departmentId && { departmentId: Number(departmentId) }),
            ...(search && {
                name: {
                    contains: search,
                    mode: "insensitive"
                }
            })
        },
        include: {
            department: true
        },
        orderBy: {
            name: "asc"
        }
    });
};
exports.getDoctors = getDoctors;
const getDoctorById = async (id) => {
    return prisma_1.default.doctor.findFirst({
        where: {
            id,
            deletedAt: null
        },
        include: {
            department: true,
            schedules: true
        }
    });
};
exports.getDoctorById = getDoctorById;
const createDoctor = async (data) => {
    return prisma_1.default.doctor.create({
        data
    });
};
exports.createDoctor = createDoctor;
const updateDoctor = async (id, data) => {
    return prisma_1.default.doctor.update({
        where: { id },
        data
    });
};
exports.updateDoctor = updateDoctor;
const deleteDoctor = async (id) => {
    return prisma_1.default.doctor.update({
        where: { id },
        data: {
            deletedAt: new Date(),
            isActive: false
        }
    });
};
exports.deleteDoctor = deleteDoctor;
const getDoctorCalendar = async (doctorId, date) => {
    const dateObj = new Date(date);
    const slots = await prisma_1.default.slot.findMany({
        where: {
            doctorId,
            date: dateObj
        },
        select: {
            startTime: true,
            endTime: true,
            status: true
        },
        orderBy: {
            startTime: "asc"
        }
    });
    return slots;
};
exports.getDoctorCalendar = getDoctorCalendar;
