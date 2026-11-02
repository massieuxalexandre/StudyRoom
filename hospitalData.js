// 2.5 — Données et fonctions partagées entre les scripts.
export const doctors = [
  'Dr. Lee',
  'Dr. Khan',
  'Dr. Sarah',
  'Dr. Julie',
  'Dr. Anna'
]

export const patients = [
  { id: 1, name: 'Alice', age: 34 },
  { id: 2, name: 'John', age: 45 },
  { id: 3, name: 'Marie', age: 29 }
]

export function addDoctor (name) {
  doctors.push(name)
}

export function findDoctor (name) {
  return doctors.includes(name) ? 'Doctor found' : 'Doctor not found'
}

export function filterByAge (minAge) {
  return patients.filter(patient => patient.age > minAge)
}

export function addPatient (name, age) {
  const patient = { id: patients.length + 1, name, age }
  patients.push(patient)
  return patient
}

// 2.6 — Validation des champs obligatoires.
export function createAppointment (doctor, patient, date) {
  if (!doctor || !patient || !date) {
    throw new Error('Missing required fields')
  }

  return { doctor, patient, date }
}

// 2.7 — Simulation d'une lecture en base de données après une seconde.
export function getHospitalData () {
  return new Promise(resolve => {
    setTimeout(() => {
      resolve({ name: 'Central Hospital', uptime: 1234 })
    }, 1000)
  })
}
