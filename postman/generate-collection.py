"""Regenerate the Postman 2.1 collection using Python's standard library."""
import json
from pathlib import Path


def check(code, extra=()):
    return [
        f'pm.test("HTTP {code}", () => pm.response.to.have.status({code}));',
        *extra,
    ]


def item(name, method, path, code=200, body=None, token='studentToken', extra=()):
    request = {'method': method, 'header': [], 'url': '{{baseUrl}}' + path}
    if token:
        request['auth'] = {'type': 'bearer', 'bearer': [
            {'key': 'token', 'value': '{{' + token + '}}', 'type': 'string'}
        ]}
    else:
        request['auth'] = {'type': 'noauth'}
    if body is not None:
        request['header'].append({'key': 'Content-Type', 'value': 'application/json'})
        request['body'] = {'mode': 'raw', 'raw': json.dumps(body, ensure_ascii=False, indent=2)}
    return {'name': name, 'request': request, 'event': [
        {'listen': 'test', 'script': {'type': 'text/javascript', 'exec': check(code, extra)}}
    ]}


def login(name, email, password, token):
    return item(name, 'POST', '/api/auth/login', body={'email': email, 'password': password},
                token=None, extra=[
                    'pm.test("Session token", () => pm.expect(pm.response.json().token).to.match(/^[a-f0-9]{64}$/));',
                    f'if (pm.response.code === 200) pm.collectionVariables.set("{token}", pm.response.json().token);'
                ])


room = {'name': 'Salle Postman', 'capacity': 6, 'floor': 1, 'buildingId': 1}
items = [
    login('01 - Connexion administrateur', 'admin@studyroom.local', 'AdminDemo123!', 'adminToken'),
    login('02 - Connexion Alice', 'alice@studyroom.local', 'StudentDemo123!', 'studentToken'),
    login('03 - Connexion Bob', 'bob@studyroom.local', 'StudentDemo123!', 'otherStudentToken'),
    item('04 - Écoles', 'GET', '/api/schools', extra=[
        'pm.test("Array", () => pm.expect(pm.response.json()).to.be.an("array"));'
    ]),
    item('05 - Bâtiments', 'GET', '/api/schools/1/buildings'),
    item('06 - Salles du bâtiment', 'GET', '/api/rooms?buildingId=1'),
    item('07 - Créer une salle', 'POST', '/api/rooms', 201, room, 'adminToken', [
        'if (pm.response.code === 201) pm.collectionVariables.set("roomId", pm.response.json().roomId);'
    ]),
    item('08 - Consulter la salle', 'GET', '/api/rooms/{{roomId}}'),
    item('09 - Modifier la salle', 'PUT', '/api/rooms/{{roomId}}', body={**room, 'capacity': 8}, token='adminToken'),
    item('10 - Création refusée à un étudiant', 'POST', '/api/rooms', 403, room),
    item('11 - Données invalides', 'POST', '/api/rooms', 400, {**room, 'capacity': 0}, 'adminToken'),
    item('12 - Définir un créneau', 'PUT', '/api/rooms/{{roomId}}/availability', body={
        'timeSlots': [{'date': '{{bookingDate}}', 'startTime': '14:00', 'endTime': '15:00', 'available': True}]
    }, token='adminToken', extra=[
        'if (pm.response.code === 200) pm.collectionVariables.set("timeSlotId", pm.response.json()[0].timeSlotId);'
    ]),
    item('13 - Consulter les disponibilités', 'GET', '/api/rooms/{{roomId}}/availability?date={{bookingDate}}', extra=[
        'pm.test("Slot available", () => pm.expect(pm.response.json()[0].available).to.eql(true));'
    ]),
    item('14 - Réserver', 'POST', '/api/reservations', 201, {'timeSlotId': '{{timeSlotId}}'}, extra=[
        'if (pm.response.code === 201) pm.collectionVariables.set("reservationId", pm.response.json().reservationId);'
    ]),
    item('15 - Refuser la double réservation', 'POST', '/api/reservations', 409, {'timeSlotId': '{{timeSlotId}}'}, 'otherStudentToken'),
    item('16 - Mes réservations', 'GET', '/api/reservations'),
    item('17 - Vue administrateur', 'GET', '/api/reservations', token='adminToken'),
    item('18 - Annulation refusée à Bob', 'DELETE', '/api/reservations/{{reservationId}}', 403, token='otherStudentToken'),
    item('19 - Annuler sa réservation', 'DELETE', '/api/reservations/{{reservationId}}', 204),
    item('20 - Créneau libéré', 'GET', '/api/rooms/{{roomId}}/availability', extra=[
        'pm.test("Slot available again", () => pm.expect(pm.response.json()[0].available).to.eql(true));'
    ]),
    item('21 - Historique protégé à la suppression', 'DELETE', '/api/rooms/{{roomId}}', 409, token='adminToken'),
    item('22 - Créer une salle sans historique', 'POST', '/api/rooms', 201, room, 'adminToken', [
        'if (pm.response.code === 201) pm.collectionVariables.set("emptyRoomId", pm.response.json().roomId);'
    ]),
    item('23 - Supprimer une salle sans historique', 'DELETE', '/api/rooms/{{emptyRoomId}}', 204, token='adminToken'),
    item('24 - Déconnexion', 'POST', '/api/auth/logout', 204),
    item('25 - Session révoquée', 'GET', '/api/rooms', 401),
    item('26 - Déconnexion Bob', 'POST', '/api/auth/logout', 204, token='otherStudentToken'),
    item('27 - Déconnexion administrateur', 'POST', '/api/auth/logout', 204, token='adminToken'),
]

collection = {
    'info': {
        'name': 'StudyRoom API',
        'description': 'Lancer après npm run db:init et npm run db:seed. Exécuter dans cet ordre. Le scénario conserve une salle et une réservation annulée pour préserver leur historique.',
        'schema': 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
    },
    'variable': [{'key': key, 'value': value} for key, value in {
        'baseUrl': 'http://localhost:3000', 'adminToken': '', 'studentToken': '',
        'otherStudentToken': '', 'roomId': '', 'emptyRoomId': '', 'timeSlotId': '', 'reservationId': ''
    }.items()],
    'event': [{'listen': 'prerequest', 'script': {'type': 'text/javascript', 'exec': [
        'const tomorrow = new Date();',
        'tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);',
        'pm.collectionVariables.set("bookingDate", tomorrow.toISOString().slice(0, 10));'
    ]}}],
    'item': items,
}

Path(__file__).with_name('StudyRoom.postman_collection.json').write_text(
    json.dumps(collection, ensure_ascii=False, indent=2) + '\n', encoding='utf-8'
)
