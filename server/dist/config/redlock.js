"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const redlock_1 = __importDefault(require("redlock"));
const redis_1 = __importDefault(require("./redis"));
const redlock = new redlock_1.default([redis_1.default], {
    retryCount: 3,
    retryDelay: 200
});
exports.default = redlock;
