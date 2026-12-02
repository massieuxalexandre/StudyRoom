import Student from '../models/student.model.js'
import { validateDeVinciStudentPayload, validateStudentPayload } from '../utils/validation.js'

export async function listStudents (_req, res, next) {
  try {
    const students = await Student.find().lean()
    res.json(students)
  } catch (err) {
    next(err)
  }
}

export async function getStudentById (req, res, next) {
  try {
    const student = await Student.findById(req.params.id).lean()
    if (!student) {
      return res.status(404).json({ error: true, message: 'Student not found' })
    }
    res.json(student)
  } catch (err) {
    next(err)
  }
}

export async function registerDeVinciStudent (req, res, next) {
  try {
    const result = validateDeVinciStudentPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }

    const existing = await Student.findOne().byEmail(result.data.email).lean()
    if (existing) {
      return res.status(200).json(existing)
    }

    const student = await Student.create(result.data)
    res.status(201).json(student)
  } catch (err) {
    next(err)
  }
}

export async function createStudent (req, res, next) {
  try {
    const result = validateStudentPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const student = await Student.create(result.data)
    res.status(201).json(student)
  } catch (err) {
    next(err)
  }
}

export async function updateStudent (req, res, next) {
  try {
    const result = validateStudentPayload(req.body)
    if (!result.valid) {
      return res.status(400).json({ error: true, message: result.message })
    }
    const student = await Student.findById(req.params.id)
    if (!student) {
      return res.status(404).json({ error: true, message: 'Student not found' })
    }
    student.name = result.data.name
    student.email = result.data.email
    await student.save()
    res.json(student)
  } catch (err) {
    next(err)
  }
}

export async function deleteStudent (req, res, next) {
  try {
    const student = await Student.findByIdAndDelete(req.params.id)
    if (!student) {
      return res.status(404).json({ error: true, message: 'Student not found' })
    }
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
