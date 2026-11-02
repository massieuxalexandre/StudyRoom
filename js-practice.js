const hopital = 'TheHospital'
const numberOfDoctors = 5
let isOpen = true

console.log('Welcome to ' + hopital + '! We have ' + numberOfDoctors + ' doctors available. Is the hospital open? ' + isOpen)

isOpen = false
console.log('Hospital status : ' + isOpen)

const doctors = ['Dr. Smith', 'Dr. Johnson', 'Dr. Lee', 'Dr. Brown', 'Dr. Davis']

for (let i = 0; i < doctors.length; i++) {
  console.log('Doctor ' + (i + 1) + ': ' + doctors[i])
}

doctors.push('Dr. Wilson')

function findDoctor (name) {
  for (let i = 0; i < doctors.length; i++) {
    if (doctors[i] === name) {
      return 'Doctor ' + name + ' is available.'
    }
  }
  return 'Doctor ' + name + ' is not available.'
}

console.log(findDoctor('Dr. Lee'))

const patient = {
  name: 'Alice Martin',
  age: 34,
  conditions: ['diabetes', 'hypertension'],
  doctor: { name: 'Dr. Lee', specialty: 'Cardiology' }
}

console.log('Patient Name: ' + patient.name)
console.log('Patient Conditions: ' + patient.conditions)
console.log(patient.name + ' is treated by ' + patient.doctor.name + ' (' + patient.doctor.specialty + ')')

patient.conditions.push('anxiety')
console.log('conditions of ' + patient.name + ' updated : ' + patient.conditions)

const patients = [
  { id: 1, name: 'Alice Martin', age: 34 },
  { id: 2, name: 'John Doe', age: 45 },
  { id: 3, name: 'Marie Curie ', age: 29 }
]

function filterByAge (minAge) {
  for (const patient of patients) {
    if (patient.age >= minAge) {
      console.log(patient)
    }
  }
}

function addPatient (name, age) {
  const newId = patients.length + 1
  patients.push({
    id: newId,
    name,
    age
  })
}

addPatient('Bob Lenon', 100)
filterByAge(30)
