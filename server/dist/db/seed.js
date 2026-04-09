"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const prisma_1 = __importDefault(require("../config/prisma"));
const password_1 = require("../utils/password");
async function main() {
    const password = await (0, password_1.hashPassword)("Sandeep086@");
    const existingAdmin = await prisma_1.default.adminUser.findUnique({
        where: {
            email: "sandeep08611@gmail.com"
        }
    });
    if (existingAdmin) {
        console.log("Admin already exists");
        return;
    }
    await prisma_1.default.adminUser.create({
        data: {
            name: "Sandeep Sharma",
            email: "sandeep08611@gmail.com",
            passwordHash: password,
            role: "SUPER_ADMIN"
        }
    });
    console.log("Admin user created");
}
main()
    .catch((e) => {
    console.error(e);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.default.$disconnect();
});
