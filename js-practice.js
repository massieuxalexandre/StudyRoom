// Lab 5, pages 3 à 6 — Exécuter avec : node js-practice.js
import {
  doctors,
  patients,
  addDoctor,
  findDoctor,
  filterByAge,
  addPatient,
  createAppointment,
  getHospitalData
} from './hospitalData.js'

// 2.1 — Variables et types de données.
console.log('\n2.1 — Variables and data types')
const hospitalName = 'Central Hospital'
let numberOfDoctors = doctors.length
let isOpen = true

if (isOpen) {
  console.log(`Welcome to ${hospitalName}! We have ${numberOfDoctors} doctors currently available.`)
}

isOpen = false
if (!isOpen) {
  console.log(`${hospitalName} is currently closed.`)
}

// 2.2 — Tableaux, boucle for...of et recherche.
console.log('\n2.2 — Arrays and loops')
for (const [index, name] of doctors.entries()) {
  console.log(`Doctor #${index + 1}: ${name}`)
}

addDoctor('Dr. Martin') // La fonction ajoute le nom avec push().
numberOfDoctors = doctors.length
console.log(`Updated doctor count: ${numberOfDoctors}`)
console.log('Dr. Lee:', findDoctor('Dr. Lee'))
console.log('Dr. Unknown:', findDoctor('Dr. Unknown'))

// 2.3 — Objets et données imbriquées.
console.log('\n2.3 — Objects and nested data')
const patient = {
  name: 'Alice Martin',
  age: 34,
  conditions: ['diabetes', 'hypertension'],
  doctor: { name: 'Dr. Lee', specialty: 'Cardiology' }
}

console.log('Doctor name:', patient.doctor.name)
console.log('Number of conditions:', patient.conditions.length)
console.log(`${patient.name} is treated by ${patient.doctor.name} (${patient.doctor.specialty}).`)
patient.conditions.push('anxiety')
console.log('Updated patient:', patient)

// 2.4 — Fonctions et filtrage d'un tableau d'objets.
console.log('\n2.4 — Functions and array filtering')
console.log('Patients older than 30:', filterByAge(30))
console.log('New patient:', addPatient('Paul', 40))
console.log('Updated patients:', patients)

// 2.5 — Les données et fonctions sont exportées par hospitalData.js.
// main.js montre leur import et leur utilisation : node main.js

// 2.6 — Un appel valide, puis un appel incomplet intercepté par catch.
console.log('\n2.6 — Error handling and validation')
try {
  console.log('Appointment:', createAppointment('Dr. Lee', 'Alice', '2026-11-15'))
  createAppointment('Dr. Lee')
} catch (err) {
  console.error('Error:', err.message)
}

// 2.7 — Attendre une promesse avec async/await.
console.log('\n2.7 — Asynchronous code')
async function showData () {
  console.log('Fetching hospital data...')
  const data = await getHospitalData()
  console.log('Data loaded:', data)
}

await showData()
