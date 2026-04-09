import prisma from "../config/prisma"

export const getDoctors = async (query: any) => {

  const { departmentId, search } = query

  return prisma.doctor.findMany({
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
  })

}

export const getDoctorById = async (id: number) => {

  return prisma.doctor.findFirst({
    where: {
      id,
      deletedAt: null
    },
    include: {
      department: true,
      schedules: true
    }
  })

}

export const createDoctor = async (data: any) => {

  return prisma.doctor.create({
    data
  })

}

export const updateDoctor = async (id: number, data: any) => {

  return prisma.doctor.update({
    where: { id },
    data
  })

}

export const deleteDoctor = async (id: number) => {

  return prisma.doctor.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false
    }
  })

}

export const getDoctorCalendar = async (
  doctorId: number,
  date: string
) => {

  const dateObj = new Date(date)

  const slots = await prisma.slot.findMany({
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
  })

  return slots

}