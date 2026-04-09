import prisma from "../config/prisma"
import { sendPushNotification } from "../integrations/firebase.service"

export const createNotification = async (data: any) => {

  const notification = await prisma.notification.create({
    data: {
      userType: data.userType,
      userId: data.userId,
      title: data.title,
      message: data.message,
      type: data.type
    }
  })

  /**
   * Send push notifications
   */
  const tokens = await prisma.deviceToken.findMany({
    where: {
      userId: data.userId,
      isActive: true
    }
  })

  for (const device of tokens) {

    await sendPushNotification(
      device.token,
      data.title,
      data.message
    )

  }

  return notification

}

export const getNotifications = async (userId: number) => {

  return prisma.notification.findMany({
    where: {
      userId,
      deletedAt: null
    },
    orderBy: {
      createdAt: "desc"
    }
  })

}

export const markAsRead = async (id: number) => {

  return prisma.notification.update({
    where: { id },
    data: {
      isRead: true,
      readAt: new Date()
    }
  })

}