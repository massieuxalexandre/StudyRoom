import { Router } from 'express'
import {
  listStudents,
  getStudentById,
  registerDeVinciStudent,
  createStudent,
  updateStudent,
  deleteStudent
} from '../controllers/student.controller.js'
import { validateObjectIdParam } from '../utils/validation.js'

const router = Router()

router.param('id', validateObjectIdParam('id'))

router.get('/', listStudents)
router.post('/register', registerDeVinciStudent)
router.get('/:id', getStudentById)
router.post('/', createStudent)
router.put('/:id', updateStudent)
router.delete('/:id', deleteStudent)

export default router
