import 'dotenv/config'

export const config = {
  port: Number(process.env.PORT || 3000),
  sessionTtlHours: Number(process.env.SESSION_TTL_HOURS || 24),
  database: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number(process.env.DB_PORT || 3307),
    database: process.env.DB_NAME || 'studyroom',
    user: process.env.DB_USER || 'studyroom',
    password: process.env.DB_PASSWORD || 'studyroom_local',
    timezone: 'Z',
    dateStrings: true,
    connectionLimit: 10
  }
}

if (!Number.isFinite(config.sessionTtlHours) || config.sessionTtlHours <= 0) {
  throw new Error('SESSION_TTL_HOURS must be a positive number')
}
