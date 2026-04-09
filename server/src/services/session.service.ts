import prisma from "../config/prisma"

export const startSession = async (data: any) => {

  return prisma.session.create({
    data: {
      id: data.sessionId,
      patientId: data.patientId || null,
      doctorId: data.doctorId || null,
      type: data.type || "CHAT",
      source: data.source || "WEBSITE",
      language: data.language || "hi-IN",
      startedAt: new Date()
    }
  })

}

export const addLog = async (data: any) => {

  return prisma.interactionLog.create({
    data: {
      sessionId: data.sessionId,
      sequence: data.sequence,
      role: data.role,
      type: data.type,
      message: data.message,
      toolName: data.toolName,
      latencyMs: data.latencyMs
    }
  })

}

export const endSession = async (sessionId: string) => {

  const session = await prisma.session.findUnique({ where: { id: sessionId } })
  let durationSec: number | null = null
  if (session?.startedAt) {
    durationSec = Math.round((Date.now() - session.startedAt.getTime()) / 1000)
  }

  return prisma.session.update({
    where: { id: sessionId },
    data: {
      status: "COMPLETED",
      endedAt: new Date(),
      durationSec
    }
  })

}

export const getSessions = async (query: any = {}) => {

  const pageNum = Number(query.page) || 1;
  const limitNum = Number(query.limit) || 10;
  const skip = (pageNum - 1) * limitNum;

  const where: any = {};
  if (query.status) {
    if (query.status === 'flagged') {
      where.isFlagged = true;
    } else if (query.status !== 'All') {
      where.status = query.status.toUpperCase();
    }
  }

  const [sessions, total] = await Promise.all([
    prisma.session.findMany({
      where,
      include: {
        patient: true,
        doctor: true,
        logs: {
          orderBy: { sequence: 'asc' },
          take: 3, // first few messages for summary preview
        },
      },
      orderBy: {
        startedAt: "desc"
      },
      skip,
      take: limitNum
    }),
    prisma.session.count({ where })
  ]);

  return {
    sessions,
    meta: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum)
    }
  };

}

export const getSessionById = async (id: string) => {

  return prisma.session.findUnique({
    where: { id },
    include: {
      logs: true,
      patient: true,
      doctor: true
    }
  })

}