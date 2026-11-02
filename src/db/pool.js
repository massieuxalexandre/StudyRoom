import mysql from 'mysql2/promise'
import { config } from '../config.js'

export const pool = mysql.createPool(config.database)

export async function transaction (operation) {
  const connection = await pool.getConnection()
  try {
    await connection.beginTransaction()
    const result = await operation(connection)
    await connection.commit()
    return result
  } catch (err) {
    await connection.rollback()
    throw err
  } finally {
    connection.release()
  }
}
