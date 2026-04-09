import { Request, Response } from "express"
import * as notificationService from "../services/notification.service"

/**
 * Get Notifications
 * GET /notifications?userId=5
 */
export const getNotifications = async (req: Request, res: Response) => {

  try {

    const userId = Number(req.query.userId)

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId is required"
      })
    }

    const notifications = await notificationService.getNotifications(userId)

    return res.json({
      success: true,
      data: notifications
    })

  } catch (error) {

    console.error("Get notifications error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications"
    })

  }

}


/**
 * Create Notification
 * POST /notifications
 */
export const createNotification = async (req: Request, res: Response) => {

  try {

    const notification = await notificationService.createNotification(req.body)

    return res.status(201).json({
      success: true,
      data: notification
    })

  } catch (error) {

    console.error("Create notification error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}


/**
 * Mark Notification As Read
 * PATCH /notifications/:id/read
 */
export const markAsRead = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Notification id is required"
      })
    }

    await notificationService.markAsRead(id)

    return res.json({
      success: true,
      message: "Notification marked as read"
    })

  } catch (error) {

    console.error("Mark notification read error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to update notification"
    })

  }

}