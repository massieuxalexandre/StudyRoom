import { mkdir, writeFile } from 'node:fs/promises'

const collectionName = 'StudyRoom API - Lab 6'
const variables = {
  baseUrl: 'http://localhost:3000',
  bookingDate: '',
  runId: '',
  roomId: '',
  studentId: '',
  reservationId: '',
  otherReservationId: ''
}
const items = []

function add (title, method, path, status, body, checks = []) {
  const name = `${String(items.length + 1).padStart(2, '0')} - ${title}`
  const request = { method, header: [], url: `{{baseUrl}}${path}` }
  if (body) {
    request.header.push({ key: 'Content-Type', value: 'application/json' })
    request.body = { mode: 'raw', raw: JSON.stringify(body, null, 2), options: { raw: { language: 'json' } } }
  }
  items.push({
    name,
    request,
    event: [{
      listen: 'test',
      script: {
        type: 'text/javascript',
        exec: [`pm.test("HTTP ${status}", () => pm.response.to.have.status(${status}));`, ...checks]
      }
    }]
  })
}

const saveId = key => `if (pm.response.code === 201) pm.collectionVariables.set("${key}", pm.response.json().id);`
const assertId = key => `pm.test("Identifiant conservé", () => pm.expect(pm.response.json().id).to.eql(Number(pm.collectionVariables.get("${key}"))));`
const assertArray = 'pm.test("Tableau JSON", () => pm.expect(pm.response.json()).to.be.an("array"));'
const room = { name: 'Salle Postman Lab 6', capacity: 6 }
const student = { name: 'Alice Postman', email: 'alice.{{runId}}@example.com' }
const booking = { roomId: '{{roomId}}', studentId: '{{studentId}}', date: '{{bookingDate}}', timeSlot: '09:00' }
const availabilityPath = '/api/rooms/{{roomId}}/availability?date={{bookingDate}}'

add('Créer une salle', 'POST', '/api/rooms', 201, room, [saveId('roomId')])
add('Lister les salles', 'GET', '/api/rooms', 200, null, [assertArray])
add('Consulter la salle', 'GET', '/api/rooms/{{roomId}}', 200, null, [assertId('roomId')])
add('Modifier la salle', 'PUT', '/api/rooms/{{roomId}}', 200, { ...room, capacity: 8, id: -1 }, [
  assertId('roomId'), 'pm.test("Capacité mise à jour", () => pm.expect(pm.response.json().capacity).to.eql(8));'
])
add('Refuser une salle invalide', 'PUT', '/api/rooms/{{roomId}}', 400, { ...room, capacity: 0 })
add('Créer un étudiant', 'POST', '/api/students', 201, student, [saveId('studentId')])
add('Lister les étudiants', 'GET', '/api/students', 200, null, [assertArray])
add('Consulter l’étudiant', 'GET', '/api/students/{{studentId}}', 200, null, [assertId('studentId')])
add('Modifier l’étudiant', 'PUT', '/api/students/{{studentId}}', 200, { ...student, name: 'Alice Martin', id: -1 }, [
  assertId('studentId'), 'pm.test("Nom mis à jour", () => pm.expect(pm.response.json().name).to.eql("Alice Martin"));'
])
add('Refuser un étudiant invalide', 'PUT', '/api/students/{{studentId}}', 400, { ...student, email: 'invalid' })
add('Refuser une adresse email dupliquée', 'POST', '/api/students', 409, student)
add('Consulter les disponibilités', 'GET', availabilityPath, 200, null, [assertArray])
add('Réserver à 09h', 'POST', '/api/reservations', 201, booking, [saveId('reservationId')])
add('Consulter la réservation', 'GET', '/api/reservations/{{reservationId}}', 200, null, [assertId('reservationId')])
add('Lister les réservations', 'GET', '/api/reservations', 200, null, [assertArray])
add('Déplacer la réservation à 10h', 'PUT', '/api/reservations/{{reservationId}}', 200, { ...booking, timeSlot: '10:00', id: -1 }, [
  assertId('reservationId'), 'pm.test("Créneau mis à jour", () => pm.expect(pm.response.json().timeSlot).to.eql("10:00"));'
])
add('Vérifier le déplacement', 'GET', availabilityPath, 200, null, [
  'pm.test("09h libéré", () => pm.expect(pm.response.json()[0].available).to.eql(true));',
  'pm.test("10h occupé", () => pm.expect(pm.response.json()[1].available).to.eql(false));'
])
add('Conserver son propre créneau', 'PUT', '/api/reservations/{{reservationId}}', 200, { ...booking, timeSlot: '10:00' })
add('Refuser une double réservation', 'POST', '/api/reservations', 409, { ...booking, timeSlot: '10:00' })
add('Créer une seconde réservation à 09h', 'POST', '/api/reservations', 201, booking, [saveId('otherReservationId')])
add('Refuser un déplacement en conflit', 'PUT', '/api/reservations/{{otherReservationId}}', 409, { ...booking, timeSlot: '10:00' })
add('Vérifier la réservation inchangée', 'GET', '/api/reservations/{{otherReservationId}}', 200, null, [
  'pm.test("09h conservé après échec", () => pm.expect(pm.response.json().timeSlot).to.eql("09:00"));'
])
add('Refuser un déplacement invalide', 'PUT', '/api/reservations/{{reservationId}}', 400, { ...booking, date: '2027-02-30' })
add('Refuser une salle inexistante', 'PUT', '/api/reservations/{{reservationId}}', 404, { ...booking, roomId: 9007199254740991 })
add('Protéger une salle réservée', 'DELETE', '/api/rooms/{{roomId}}', 409)
add('Protéger un étudiant avec réservation', 'DELETE', '/api/students/{{studentId}}', 409)
add('Annuler la première réservation', 'DELETE', '/api/reservations/{{reservationId}}', 204)
add('Annuler la seconde réservation', 'DELETE', '/api/reservations/{{otherReservationId}}', 204)
add('Vérifier les créneaux libérés', 'GET', availabilityPath, 200, null, [
  'pm.test("Tous les créneaux sont libres", () => pm.expect(pm.response.json().every(slot => slot.available)).to.eql(true));'
])
add('Réservation supprimée', 'GET', '/api/reservations/{{reservationId}}', 404)
add('Refuser la modification d’une réservation absente', 'PUT', '/api/reservations/{{reservationId}}', 404, booking)
add('Refuser une seconde annulation', 'DELETE', '/api/reservations/{{reservationId}}', 404)
add('Supprimer la salle', 'DELETE', '/api/rooms/{{roomId}}', 204)
add('Salle supprimée', 'GET', '/api/rooms/{{roomId}}', 404)
add('Supprimer l’étudiant', 'DELETE', '/api/students/{{studentId}}', 204)
add('Étudiant supprimé', 'GET', '/api/students/{{studentId}}', 404)
add('Identifiant mal formé', 'GET', '/api/rooms/invalid', 400)

const prerequest = [
  'if (pm.info.requestName === "01 - Créer une salle") {',
  '  const tomorrow = new Date();',
  '  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);',
  '  pm.collectionVariables.set("bookingDate", tomorrow.toISOString().slice(0, 10));',
  '  pm.collectionVariables.set("runId", pm.variables.replaceIn("{{$guid}}"));',
  '}'
]
const description = 'CRUD complet du lab 6 : salles, étudiants, réservations. Lancer npm run dev puis exécuter dans l’ordre. Le scénario nettoie uniquement les ressources qu’il crée.'
const collection = {
  info: { name: collectionName, description, schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json' },
  variable: Object.entries(variables).map(([key, value]) => ({ key, value })),
  event: [{ listen: 'prerequest', script: { type: 'text/javascript', exec: prerequest } }],
  item: items
}
const postmanDirectory = new URL('../postman/', import.meta.url)
const localDirectory = new URL(`collections/${collectionName}/`, postmanDirectory)
await mkdir(new URL('.resources/', localDirectory), { recursive: true })
await writeFile(new URL('StudyRoom.postman_collection.json', postmanDirectory), JSON.stringify(collection, null, 2) + '\n')

// Keep the importable JSON and the Postman Local View collection in sync.
const indent = (lines, spaces) => lines.map(line => ' '.repeat(spaces) + line).join('\n')
const definition = [
  '$kind: collection',
  `description: ${JSON.stringify(description)}`,
  'variables:',
  ...Object.entries(variables).map(([key, value]) => `  ${key}: ${JSON.stringify(value)}`),
  'scripts:',
  '  - type: http:beforeRequest',
  '    code: |-',
  indent(prerequest, 6),
  '    language: text/javascript'
].join('\n') + '\n'
await writeFile(new URL('.resources/definition.yaml', localDirectory), definition)
for (const [index, item] of items.entries()) {
  const lines = ['$kind: http-request', `url: ${JSON.stringify(item.request.url)}`, `method: ${item.request.method}`]
  if (item.request.body) {
    lines.push('headers:', '  Content-Type: application/json', 'body:', '  type: json', '  content: |-', indent(item.request.body.raw.split('\n'), 4))
  }
  lines.push('scripts:', '  - type: afterResponse', '    code: |-', indent(item.event[0].script.exec, 6), '    language: text/javascript', `order: ${(index + 1) * 1000}`)
  await writeFile(new URL(`${item.name}.request.yaml`, localDirectory), lines.join('\n') + '\n')
}
console.log(`Generated ${items.length} Postman requests (JSON and Local View).`)
