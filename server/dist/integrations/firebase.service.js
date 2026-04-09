"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendPushNotification = void 0;
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const firebase_service_account_json_1 = __importDefault(require("../config/firebase-service-account.json"));
firebase_admin_1.default.initializeApp({
    credential: firebase_admin_1.default.credential.cert(firebase_service_account_json_1.default)
});
const sendPushNotification = async (token, title, message) => {
    try {
        await firebase_admin_1.default.messaging().send({
            token,
            notification: {
                title,
                body: message
            }
        });
        console.log("Push sent");
    }
    catch (error) {
        console.error("Firebase push error:", error);
    }
};
exports.sendPushNotification = sendPushNotification;
