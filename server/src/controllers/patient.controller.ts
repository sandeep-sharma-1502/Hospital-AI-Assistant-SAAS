import { Request, Response } from "express"
import * as patientService from "../services/patient.service"

/**
 * Create Patient
 */
export const createPatient = async (req: Request, res: Response) => {

  try {

    const patient = await patientService.createPatient(req.body)

    return res.status(201).json({
      success: true,
      data: patient
    })

  } catch (error) {

    console.error("Create patient error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Get Patients
 */
export const getPatients = async (req: Request, res: Response) => {

  try {

    const patients = await patientService.getPatients(req.query)

    return res.json({
      success: true,
      data: patients
    })

  } catch (error) {

    console.error("Get patients error:", error)

    return res.status(500).json({
      success: false,
      message: "Failed to fetch patients"
    })

  }

}

/**
 * Get Patient By ID
 */
export const getPatientById = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient id"
      })
    }

    const patient = await patientService.getPatientById(id)

    return res.json({
      success: true,
      data: patient
    })

  } catch (error) {

    console.error("Get patient error:", error)

    return res.status(404).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Update Patient
 */
export const updatePatient = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient id"
      })
    }

    const patient = await patientService.updatePatient(id, req.body)

    return res.json({
      success: true,
      data: patient
    })

  } catch (error) {

    console.error("Update patient error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Delete Patient (Soft Delete)
 */
export const deletePatient = async (req: Request, res: Response) => {

  try {

    const id = Number(req.params.id)

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient id"
      })
    }

    await patientService.deletePatient(id)

    return res.json({
      success: true,
      message: "Patient deleted successfully"
    })

  } catch (error) {

    console.error("Delete patient error:", error)

    return res.status(400).json({
      success: false,
      message: (error as Error).message
    })

  }

}

/**
 * Patient Appointment History
 */
export const getPatientAppointments = async (
  req: Request,
  res: Response
) => {

  try {

    const patientId = Number(req.params.id)

    if (!patientId) {
      return res.status(400).json({
        success: false,
        message: "Invalid patient id"
      })
    }

    const appointments = await patientService.getPatientAppointments(
      patientId
    )

    return res.json({
      success: true,
      data: appointments
    })

  } catch (error) {

    console.error("Patient appointments error:", error)

    return res.status(500).json({
      success: false,
      message: (error as Error).message
    })

  }

}

export const searchPatients = async (req: Request, res: Response) => {

  try {

    const q = req.query.q as string;

    const patients = await patientService.searchPatients(q);

    return res.json({
      success: true,
      data: patients
    });

  } catch (error) {

    console.error("Search patients error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search patients"
    });

  }

};