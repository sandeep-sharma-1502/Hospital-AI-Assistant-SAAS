"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteDepartment = exports.updateDepartment = exports.createDepartment = exports.getDepartmentById = exports.getDepartments = void 0;
const prisma_1 = __importDefault(require("../config/prisma"));
const api_error_1 = require("../utils/api-error");
const getDepartments = async () => {
    return prisma_1.default.department.findMany({
        where: {
            deletedAt: null,
            isActive: true
        },
        orderBy: { displayOrder: "asc" }
    });
};
exports.getDepartments = getDepartments;
const getDepartmentById = async (id) => {
    const department = await prisma_1.default.department.findFirst({
        where: {
            id,
            deletedAt: null
        }
    });
    if (!department) {
        throw new api_error_1.ApiError(404, "Department not found");
    }
    return department;
};
exports.getDepartmentById = getDepartmentById;
const createDepartment = async (data) => {
    return prisma_1.default.department.create({
        data
    });
};
exports.createDepartment = createDepartment;
const updateDepartment = async (id, data) => {
    const existing = await prisma_1.default.department.findFirst({
        where: {
            id,
            deletedAt: null
        }
    });
    if (!existing) {
        throw new api_error_1.ApiError(404, "Department not found");
    }
    return prisma_1.default.department.update({
        where: { id },
        data
    });
};
exports.updateDepartment = updateDepartment;
const deleteDepartment = async (id) => {
    const existing = await prisma_1.default.department.findFirst({
        where: {
            id,
            deletedAt: null
        }
    });
    if (!existing) {
        throw new api_error_1.ApiError(404, "Department not found");
    }
    return prisma_1.default.department.update({
        where: { id },
        data: {
            deletedAt: new Date(),
            isActive: false
        }
    });
};
exports.deleteDepartment = deleteDepartment;
