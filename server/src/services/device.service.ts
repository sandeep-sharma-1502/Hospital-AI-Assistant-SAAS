import prisma from "../config/prisma"

export const registerDeviceToken = async (data: any) => {

  const existing = await prisma.deviceToken.findUnique({
    where: { token: data.token }
  })

  if (existing) {
    return existing
  }

  return prisma.deviceToken.create({
    data: {
      token: data.token,
      userType: data.userType,
      userId: data.userId,
      platform: data.platform,
      provider: "FCM"
    }
  })

}