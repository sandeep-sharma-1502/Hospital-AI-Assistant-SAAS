import prisma from "../config/prisma"

/**
 * Create Patient
 */
export const createPatient = async (data: any) => {

  if (!data.phone || !data.name) {
    throw new Error("Name and phone are required")
  }

  const existing = await prisma.patient.findUnique({
    where: { phone: data.phone }
  })

  /**
   * If patient already exists → return existing
   */
  if (existing && !existing.deletedAt) {
    return existing
  }

  const patientCode = `P${Date.now()}`

  return prisma.patient.create({
    data: {
      patientCode,
      name: data.name,
      phone: data.phone,
      email: data.email,
      gender: data.gender,
      dateOfBirth: data.dateOfBirth
    }
  })

}

/**
 * Get Patients
 */
export const getPatients = async (query: any) => {

  const { phone, name } = query

  return prisma.patient.findMany({
    where: {
      deletedAt: null,

      ...(phone && { phone }),

      ...(name && {
        name: {
          contains: name,
          mode: "insensitive"
        }
      })
    },
    orderBy: {
      createdAt: "desc"
    }
  })

}

/**
 * Get Patient By ID
 */
export const getPatientById = async (id: number) => {

  const patient = await prisma.patient.findFirst({
    where: {
      id,
      deletedAt: null
    },
    include: {
      appointments: {
        orderBy: {
          date: "desc"
        }
      }
    }
  })

  if (!patient) {
    throw new Error("Patient not found")
  }

  return patient

}

/**
 * Update Patient
 */
export const updatePatient = async (id: number, data: any) => {

  const patient = await prisma.patient.findFirst({
    where: {
      id,
      deletedAt: null
    }
  })

  if (!patient) {
    throw new Error("Patient not found")
  }

  return prisma.patient.update({
    where: { id },
    data
  })

}

/**
 * Soft Delete Patient
 */
export const deletePatient = async (id: number) => {

  const patient = await prisma.patient.findUnique({
    where: { id }
  })

  if (!patient) {
    throw new Error("Patient not found")
  }

  return prisma.patient.update({
    where: { id },
    data: {
      deletedAt: new Date()
    }
  })

}

/**
 * Patient Appointment History
 */
export const getPatientAppointments = async (patientId: number) => {

  const patient = await prisma.patient.findUnique({
    where: { id: patientId }
  })

  if (!patient) {
    throw new Error("Patient not found")
  }

  const appointments = await prisma.appointment.findMany({
    where: {
      patientId,
      deletedAt: null
    },
    include: {
      doctor: {
        select: {
          id: true,
          name: true,
          specialization: true
        }
      }
    },
    orderBy: {
      date: "desc"
    }
  })

  return appointments

}

export const searchPatients = async (query: string) => {

  if (!query) return [];

  return prisma.patient.findMany({
    where: {
      OR: [
        {
          name: {
            contains: query,
            mode: "insensitive"
          }
        },
        {
          phone: {
            contains: query
          }
        }
      ]
    },
    take: 10,
    orderBy: {
      createdAt: "desc"
    }
  });

};