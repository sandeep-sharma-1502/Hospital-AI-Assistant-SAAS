import admin from "firebase-admin"
import serviceAccount from "../config/firebase-service-account.json"

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount as admin.ServiceAccount)
})

export const sendPushNotification = async (
  token: string,
  title: string,
  message: string
) => {

  try {

    await admin.messaging().send({
      token,
      notification: {
        title,
        body: message
      }
    })

    console.log("Push sent")

  } catch (error) {

    console.error("Firebase push error:", error)

  }

}