import { getPackageInfo, getRuntimeInfo } from '../utils/appInfo.js'

export function getRoot (_req, res) {
  res.json({ ok: true, message: 'StudyRoom API' })
}

export function getHealth (_req, res) {
  res.status(200).send('OK')
}

export function getVersion (_req, res) {
  const { version } = getPackageInfo()
  res.status(200).json({ version })
}

export function getInfo (_req, res) {
  const info = { ...getPackageInfo(), ...getRuntimeInfo() }
  res.status(200).json(info)
}

export function triggerBoom (_req, _res, next) {
  const err = new Error('Boom!')
  err.status = 500
  next(err)
}
