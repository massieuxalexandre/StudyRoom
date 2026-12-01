import assert from 'node:assert/strict'

// Lancer d'abord : PORT=3001 npm run dev
const baseUrl = (process.env.STUDYROOM_URL || 'http://localhost:3001').replace(/\/$/, '')
const tomorrow = new Date()
tomorrow.setUTCDate(tomorrow.getUTCDate() + 1)
const date = tomorrow.toISOString().slice(0, 10)
let roomId
let studentId
let reservationId
let step = 0

async function request (label, method, path, expectedStatus, body) {
  const response = await fetch(baseUrl + path, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(5000)
  })
  const text = await response.text()
  console.log(`${String(++step).padStart(2, '0')}. ${label} : ${method} ${path} → ${response.status}`)
  assert.equal(response.status, expectedStatus, `Réponse attendue : ${expectedStatus}. Réponse reçue : ${text}`)
  if (expectedStatus === 204) assert.equal(text, '')
  return text ? JSON.parse(text) : null
}

// En cas d'échec, essayer de nettoyer uniquement les objets créés par cette démo.
async function cleanup () {
  for (const [entity, id] of [['reservations', reservationId], ['rooms', roomId], ['students', studentId]]) {
    if (id !== undefined) {
      try {
        await fetch(`${baseUrl}/api/${entity}/${id}`, { method: 'DELETE', signal: AbortSignal.timeout(5000) })
      } catch {
        console.error(`Nettoyage impossible pour ${entity}/${id} : vérifier que le serveur est lancé.`)
      }
    }
  }
}

console.log(`\nStudyRoom — démonstration du Lab 6\nAPI : ${baseUrl}\n`)
try {
  const room = await request('Créer une salle', 'POST', '/api/rooms', 201, { name: 'Salle démo Lab 6', capacity: 6 })
  roomId = room.id
  assert.deepEqual(await request('Lire la salle par id', 'GET', `/api/rooms/${roomId}`, 200), room)
  const updatedRoom = await request('Passer la capacité à 8', 'PUT', `/api/rooms/${roomId}`, 200, { name: room.name, capacity: 8 })
  assert.equal(updatedRoom.id, roomId)
  assert.equal(updatedRoom.capacity, 8)

  const student = await request('Créer un étudiant', 'POST', '/api/students', 201, { name: 'Alice Démo', email: 'alice.demo@example.com' })
  studentId = student.id
  await request('Lire cet étudiant', 'GET', `/api/students/${studentId}`, 200)
  const updatedStudent = await request('Modifier son nom', 'PUT', `/api/students/${studentId}`, 200, { name: 'Alice Martin', email: student.email })
  assert.equal(updatedStudent.id, studentId)
  assert.equal(updatedStudent.name, 'Alice Martin')

  const booking = { roomId, studentId, date, timeSlot: '09:00' }
  const reservation = await request('Réserver à 9 h', 'POST', '/api/reservations', 201, booking)
  reservationId = reservation.id
  await request('Lire la réservation', 'GET', `/api/reservations/${reservationId}`, 200)
  await request('Refuser une double réservation', 'POST', '/api/reservations', 409, booking)
  await request('Protéger la salle réservée', 'DELETE', `/api/rooms/${roomId}`, 409)
  await request('Protéger l’étudiant référencé', 'DELETE', `/api/students/${studentId}`, 409)

  const moved = await request('Déplacer la réservation à 10 h', 'PUT', `/api/reservations/${reservationId}`, 200, { ...booking, timeSlot: '10:00' })
  assert.equal(moved.id, reservationId)
  assert.equal(moved.timeSlot, '10:00')
  const slots = await request('Vérifier les disponibilités', 'GET', `/api/rooms/${roomId}/availability?date=${date}`, 200)
  assert.equal(slots.find(slot => slot.timeSlot === '09:00').available, true)
  assert.equal(slots.find(slot => slot.timeSlot === '10:00').available, false)
  console.log('    Vérifié : 9 h libre ; 10 h occupé ; identifiant de réservation conservé.')

  await request('Annuler la réservation', 'DELETE', `/api/reservations/${reservationId}`, 204)
  await request('Vérifier qu’elle a disparu', 'GET', `/api/reservations/${reservationId}`, 404)
  reservationId = undefined
  await request('Supprimer la salle libérée', 'DELETE', `/api/rooms/${roomId}`, 204)
  roomId = undefined
  await request('Supprimer l’étudiant libéré', 'DELETE', `/api/students/${studentId}`, 204)
  studentId = undefined
  console.log(`\nDÉMO RÉUSSIE — ${step} réponses HTTP vérifiées ; objets de démonstration nettoyés.\n`)
} catch (error) {
  console.error(`\nDÉMO INTERROMPUE : ${error.message}`)
  console.error(`Vérifier l’API : ${baseUrl}. Pour le port 3001 : PORT=3001 npm run dev`)
  process.exitCode = 1
} finally {
  await cleanup()
}
