import prisma from "../config/prisma"
import { ApiError } from "../utils/api-error"
import type { Prisma } from "../generated/prisma/client"

export const getDepartments = async () => {

  return prisma.department.findMany({
    where: {
      deletedAt: null,
      isActive: true
    },
    orderBy: { displayOrder: "asc" }
  })
}

export const getDepartmentById = async (id: number) => {

  const department = await prisma.department.findFirst({
    where: {
      id,
      deletedAt: null
    }
  })

  if (!department) {
    throw new ApiError(404, "Department not found")
  }

  return department
}

export const createDepartment = async (
  data: Prisma.DepartmentCreateInput
) => {

  return prisma.department.create({
    data
  })
}

export const updateDepartment = async (
  id: number,
  data: Prisma.DepartmentUpdateInput
) => {

  const existing = await prisma.department.findFirst({
    where: {
      id,
      deletedAt: null
    }
  })

  if (!existing) {
    throw new ApiError(404, "Department not found")
  }

  return prisma.department.update({
    where: { id },
    data
  })
}

export const deleteDepartment = async (id: number) => {

  const existing = await prisma.department.findFirst({
    where: {
      id,
      deletedAt: null
    }
  })

  if (!existing) {
    throw new ApiError(404, "Department not found")
  }

  return prisma.department.update({
    where: { id },
    data: {
      deletedAt: new Date(),
      isActive: false
    }
  })
}

