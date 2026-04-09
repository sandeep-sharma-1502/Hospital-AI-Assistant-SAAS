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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteDepartment = exports.updateDepartment = exports.createDepartment = exports.getDepartmentById = exports.getDepartments = void 0;
const slugify_1 = __importDefault(require("slugify"));
const departmentService = __importStar(require("../services/department.service"));
const async_handler_1 = require("../utils/async-handler");
const api_response_1 = require("../utils/api-response");
exports.getDepartments = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const departments = await departmentService.getDepartments();
    res.json(new api_response_1.ApiResponse(200, departments, "Departments fetched"));
});
exports.getDepartmentById = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    const department = await departmentService.getDepartmentById(id);
    res.json(new api_response_1.ApiResponse(200, department, "Department fetched"));
});
exports.createDepartment = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const { name, code, description } = req.body;
    const baseSlug = (0, slugify_1.default)(name, { lower: true });
    const slug = `${baseSlug}-${Date.now()}`;
    const department = await departmentService.createDepartment({
        name,
        code,
        slug,
        description
    });
    res.json(new api_response_1.ApiResponse(201, department, "Department created"));
});
exports.updateDepartment = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    const department = await departmentService.updateDepartment(id, req.body);
    res.json(new api_response_1.ApiResponse(200, department, "Department updated"));
});
exports.deleteDepartment = (0, async_handler_1.asyncHandler)(async (req, res) => {
    const id = Number(req.params.id);
    await departmentService.deleteDepartment(id);
    res.json(new api_response_1.ApiResponse(200, {}, "Department deleted"));
});
