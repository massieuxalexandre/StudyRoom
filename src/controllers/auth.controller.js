import { createHash, randomBytes } from 'node:crypto'
import Student from '../models/student.model.js'
import Session from '../models/session.model.js'
import { defaultStudentPassword, hashSecret, matchesSecret } from '../utils/credentials.js'
import { isStudentEmail, isStudyYear, studentEmailError, studentSchools } from '../utils/validation.js'

const cookieName = 'studyroom_session'
const sessionDuration = 8 * 60 * 60 * 1000
const cookieOptions = req => ({ httpOnly: true, sameSite: 'strict', secure: req.secure, path: '/' })
const tokenDigest = token => createHash('sha256').update(token).digest('hex')
const publicStudent = ({ _id, name, email, school, studyYear }) => ({ _id, name, email, school, studyYear })
const normalizeEmail = value => typeof value === 'string' ? value.trim().toLowerCase() : ''

function sessionId (req) {
  const cookies = req.headers.cookie?.split(';') ?? []
  const token = cookies.map(cookie => cookie.trim()).find(cookie => cookie.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1)
  return /^[\w-]{43}$/.test(token ?? '') ? tokenDigest(token) : null
}

async function sessionStudent (req) {
  const id = sessionId(req)
  if (!id) return null
  const session = await Session.findOne({ _id: id, expiresAt: { $gt: new Date() } }).lean()
  if (!session) return null
  const student = await Student.findById(session.studentId).select('name email school studyYear').lean()
  return student && isStudentEmail(student.email) ? publicStudent(student) : null
}

async function startSession (req, res, student, status) {
  const token = randomBytes(32).toString('base64url')
  await Session.create({ _id: tokenDigest(token), studentId: student._id, expiresAt: new Date(Date.now() + sessionDuration) })
  const previous = sessionId(req)
  if (previous) await Session.deleteOne({ _id: previous })
  res.cookie(cookieName, token, { ...cookieOptions(req), maxAge: sessionDuration }).status(status).json({ student: publicStudent(student) })
}

export async function requireStudent (req, res, next) {
  try {
    req.student = await sessionStudent(req)
    if (!req.student) return res.status(401).json({ error: true, message: 'Student login required' })
    next()
  } catch (error) {
    next(error)
  }
}

export async function login (req, res, next) {
  try {
    const email = normalizeEmail(req.body.email)
    const { password } = req.body
    if (!isStudentEmail(email)) return res.status(400).json({ error: true, message: studentEmailError })
    const accounts = await Student.find().byEmail(email).select('+passwordHash').limit(2).lean()
    if (!accounts.length) return res.status(202).json({ registrationRequired: true, email })
    if (accounts.length !== 1 || typeof password !== 'string' || !password || password.length > 128) {
      return res.status(401).json({ error: true, message: 'Invalid student credentials' })
    }
    const [student] = accounts
    const hash = student.passwordHash ?? await hashSecret(defaultStudentPassword)
    if (!await matchesSecret(password, hash)) {
      return res.status(401).json({ error: true, message: 'Invalid student credentials' })
    }
    if (!student.passwordHash) {
      await Student.updateOne({ _id: student._id, passwordHash: { $exists: false } }, { $set: { passwordHash: hash } })
    }
    await startSession(req, res, student, 200)
  } catch (error) {
    next(error)
  }
}

export async function register (req, res, next) {
  try {
    const email = normalizeEmail(req.body.email)
    const { school, studyYear } = req.body
    if (!isStudentEmail(email)) return res.status(400).json({ error: true, message: studentEmailError })
    if (!studentSchools.includes(school)) return res.status(400).json({ error: true, message: 'Choose EMLV or ESILV' })
    if (!isStudyYear(studyYear)) return res.status(400).json({ error: true, message: 'Choose a study year between 1 and 5' })

    const name = email.split('@')[0].replace('.', ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase())
    const student = await Student.create({ name, email, school, studyYear })
    await startSession(req, res, student, 201)
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ error: true, message: 'This student email is already registered' })
    next(error)
  }
}

export async function getSession (req, res, next) {
  try {
    res.json({ student: await sessionStudent(req) })
  } catch (error) {
    next(error)
  }
}

export async function logout (req, res, next) {
  try {
    const id = sessionId(req)
    if (id) await Session.deleteOne({ _id: id })
    res.clearCookie(cookieName, cookieOptions(req)).status(204).end()
  } catch (error) {
    next(error)
  }
}
