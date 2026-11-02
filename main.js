import { doctors, addDoctor, createAppointment, showData } from './hospitalData.js'

addDoctor('Dr. Lee')
console.log('Updated doctors:', doctors)

try {
  console.log(createAppointment('Dr. Lee', 'Alice', '2025-03-15'))
  console.log(createAppointment('Dr. Lee'))
} catch (err) {
  console.error('Error:', err.message)
}

showData()
