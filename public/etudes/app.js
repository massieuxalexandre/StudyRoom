/* eslint-env browser */

const $ = id => document.getElementById(id)
const form = $('booking-form')
const roomSelect = $('booking-room')
const dateInput = $('booking-date')
const slotsList = $('booking-slots')
const bookingShare = $('booking-share')
const bookingCode = $('booking-code')
const dialog = $('action-dialog')
const dialogForm = $('dialog-form')
const placeholderTimes = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00']
const studentEmailPattern = '[A-Za-z]+(?:-[A-Za-z]+)*\\.[A-Za-z]+(?:-[A-Za-z]+)*@edu\\.devinci\\.fr'
const studentEmailPlaceholder = 'prenom.nom@edu.devinci.fr'
const studyYearLabel = year => year === 1 ? '1re année' : `${year}e année`
const dateFormatter = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium', timeZone: 'UTC' })
const entityLabels = {
  rooms: { create: 'Ajouter une salle', edit: 'Modifier la salle', saved: 'Salle enregistrée.', deleted: 'Salle supprimée.' },
  students: { create: 'Ajouter un étudiant', edit: 'Modifier l’étudiant', saved: 'Étudiant enregistré.', deleted: 'Étudiant supprimé.' }
}
const errorMessages = {
  'Room not found': 'Cette salle est introuvable.',
  'Student not found': 'Cet étudiant est introuvable.',
  'Reservation not found': 'Cette réservation est introuvable.',
  'This room is already reserved for this date and time slot': 'Ce créneau est déjà réservé pour cette salle.',
  "Cancel this room's reservations before deleting it": 'Annulez d’abord les réservations de cette salle.',
  "Cancel this student's reservations before deleting it": 'Cet étudiant est inscrit à une réservation. Annulez d’abord la réservation concernée.',
  'Use a prenom.nom@edu.devinci.fr email address': 'Utilisez votre adresse prenom.nom@edu.devinci.fr.',
  'This student email is already registered': 'Cette adresse étudiante est déjà enregistrée.',
  'Choose EMLV or ESILV': 'Choisissez votre école, EMLV ou ESILV.',
  'Choose a study year between 1 and 5': 'Choisissez votre année d’étude, de la 1re à la 5e.',
  'Student login required': 'Connectez-vous avec votre compte étudiant.',
  'Invalid student credentials': 'Adresse étudiante ou mot de passe incorrect.',
  'Use your own student account': 'Cette réservation est gérée par son organisateur.',
  'The reservation code must contain exactly four digits': 'Saisissez un code composé de quatre chiffres.',
  'Incorrect reservation code': 'Le code d’invitation est incorrect.',
  'This reservation does not accept participants': 'Cette réservation ne peut pas être rejointe.',
  'Too many code attempts. Try again in a few minutes': 'Trop de tentatives. Réessayez dans quelques minutes.',
  'The room has no seats left': 'La salle ne dispose pas d’assez de places.',
  'The organizer is already a participant': 'Cet étudiant participe déjà à la réservation. Choisissez un autre organisateur.',
  'This reservation has changed. Refresh and try again': 'La réservation a changé. Vérifiez le créneau et réessayez.',
  'Internal Server Error': 'StudyRoom a rencontré une erreur. Réessayez dans un instant.'
}

const state = {
  student: null,
  rooms: [],
  students: [],
  reservations: [],
  loaded: false,
  loading: false,
  editing: null,
  selectedTime: '',
  slots: null,
  slotError: false,
  bookingBusy: false
}
let dataRequest = 0
let availabilityRequest
let dialogAction
let dialogBusy = false
let toastTimer

function node (tag, className, text) {
  const element = document.createElement(tag)
  if (className) element.className = className
  if (text) element.textContent = text
  return element
}

function actionButton (label, action, style = 'secondary') {
  const button = node('button', `button small ${style}`, label)
  button.type = 'button'
  button.addEventListener('click', action)
  return button
}

function today () {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

async function api (path, { method = 'GET', body, signal } = {}) {
  let response
  try {
    response = await fetch(`/api/${path}`, {
      method,
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
      ...(body && { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('Impossible de joindre StudyRoom. Réessayez dans un instant.')
  }
  if (response.status === 204) return null
  const payload = await response.json().catch(() => null)
  if (!response.ok || !payload) {
    const error = new Error(errorMessages[payload?.message] ?? payload?.message ?? 'StudyRoom n’a pas pu traiter la demande.')
    error.status = response.status
    throw error
  }
  return payload
}

function setError (id, message = '') {
  const element = $(id)
  element.textContent = message
  element.hidden = !message
}

function announce (message) {
  clearTimeout(toastTimer)
  $('toast').textContent = message
  toastTimer = setTimeout(() => { $('toast').textContent = '' }, 5000)
}

function setSession (student) {
  state.student = student
  $('account-name').textContent = student?.name ?? ''
  $('account-name').hidden = !student
  $('login-button').hidden = Boolean(student)
  $('logout-button').hidden = !student
  $('booking-login').hidden = Boolean(student)
  $('booking-account-status').textContent = student
    ? `Réservation au nom de ${student.name}.`
    : 'Connectez-vous avec votre adresse étudiante pour réserver.'
  if (!student && state.editing) prepareBooking()
  syncBookingForm()
  if (state.loaded) renderCollections()
}

function setOptions (select, items, placeholder, empty, current) {
  const initial = new Option(items.length ? placeholder : empty, '')
  initial.disabled = true
  select.replaceChildren(initial, ...items.map(item => new Option(item.name, item._id)))
  select.value = items.some(item => item._id === current) ? current : ''
  select.disabled = !items.length || state.bookingBusy
}

function renderRoute (moveFocus = false) {
  const hash = location.hash.slice(1)
  const page = ['reservations', 'gestion'].includes(hash) ? hash : 'reserver'
  document.querySelectorAll('[data-page]').forEach(section => { section.hidden = section.dataset.page !== page })
  document.querySelectorAll('[data-nav]').forEach(link => {
    if (link.dataset.nav === page) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  if (!moveFocus) return
  const target = { creneaux: 'creneaux', reservations: 'reservations-title', gestion: 'management-title' }[hash]
  if (target) {
    $(target).focus({ preventScroll: true })
    $(target).closest('.workspace').scrollIntoView({ block: 'start' })
  } else if (hash === 'reserver') {
    $('content').focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
}

function goTo (hash) {
  if (location.hash === `#${hash}`) renderRoute(true)
  else location.hash = hash
}

function emptyState (message) {
  const box = node('p', 'empty-state')
  const mark = node('span', 'empty-mark', '▤')
  mark.setAttribute('aria-hidden', 'true')
  box.append(mark, node('span', '', message))
  return box
}

function record (title, subtitle, icon, actions = []) {
  const line = node('li', 'record')
  const mark = node('span', 'record-icon', icon)
  mark.setAttribute('aria-hidden', 'true')
  const info = node('div', 'record-info')
  info.append(node('strong', '', title), node('span', '', subtitle))
  line.append(mark, info)
  if (actions.length) {
    const controls = node('div', 'record-actions')
    controls.append(...actions)
    line.append(controls)
  }
  return line
}

function renderList (id, items, makeRecord, empty) {
  const target = $(id)
  target.setAttribute('aria-busy', String(state.loading))
  if (!items.length) {
    const message = state.loading ? 'Chargement…' : state.loaded ? empty : 'Données indisponibles.'
    target.replaceChildren(emptyState(message))
    return
  }
  const list = node('ul', 'record-list')
  list.append(...items.map(makeRecord))
  target.replaceChildren(list)
}

function reservationRecord (booking, withActions) {
  const room = state.rooms.find(item => item._id === booking.roomId)
  const student = state.students.find(item => item._id === booking.studentId)?.name ?? 'Étudiant indisponible'
  const date = dateFormatter.format(new Date(`${booking.date}T00:00:00Z`))
  const guests = booking.participantIds ?? []
  const occupied = 1 + guests.length
  const full = room && occupied >= room.capacity
  const isOrganizer = booking.studentId === state.student?._id
  const isGuest = guests.includes(state.student?._id)
  const actions = withActions && isOrganizer
    ? [actionButton('Modifier', () => editBooking(booking)), actionButton('Annuler', () => confirmRemoval('reservations', booking), 'danger')]
    : []
  if (withActions && booking.joinable && !full && !isOrganizer && !isGuest) {
    actions.unshift(actionButton(state.student ? 'Rejoindre' : 'Se connecter pour rejoindre', () => {
      if (state.student) openJoinDialog(booking, room?.name, date)
      else openLoginDialog()
    }, 'primary'))
  }
  const row = record(room?.name ?? 'Salle indisponible', `${date} à ${booking.timeSlot} · ${student}`, '▦', actions)
  const info = row.querySelector('.record-info')
  if (booking.joinable) {
    const status = full ? 'Complet' : 'Sur invitation'
    const seats = room ? ` · ${occupied}/${room.capacity} places` : ''
    info.append(node('span', 'record-state', status + seats))
  }
  if (withActions && guests.length) {
    const names = guests.map(id => state.students.find(item => item._id === id)?.name ?? 'Étudiant indisponible')
    info.append(node('span', '', `Avec ${names.join(', ')}`))
  }
  return row
}

function entityRecord (type, item) {
  const subtitle = type === 'rooms'
    ? `${item.capacity} ${item.capacity === 1 ? 'place' : 'places'}`
    : [item.email, item.school, item.studyYear && studyYearLabel(item.studyYear)].filter(Boolean).join(' · ')
  return record(item.name, subtitle, type === 'rooms' ? '▦' : '▤', [
    actionButton('Modifier', () => openEntityDialog(type, item)),
    actionButton('Supprimer', () => confirmRemoval(type, item), 'danger')
  ])
}

function renderCollections () {
  const sorted = [...state.reservations].sort((a, b) => `${a.date} ${a.timeSlot}`.localeCompare(`${b.date} ${b.timeSlot}`))
  const upcoming = sorted.filter(item => item.date >= today())
  const past = sorted.filter(item => item.date < today()).reverse()
  renderList('upcoming', upcoming.slice(0, 3), item => reservationRecord(item, false), 'Aucune réservation à venir.')
  renderList('reservation-list', [...upcoming, ...past], item => reservationRecord(item, true), 'Aucune réservation enregistrée.')
  renderList('room-list', state.rooms, item => entityRecord('rooms', item), 'Aucune salle enregistrée.')
  renderList('student-list', state.students, item => entityRecord('students', item), 'Aucun étudiant enregistré.')
}

async function refreshData (selection = {}) {
  const request = ++dataRequest
  state.loading = true
  $('retry-data').disabled = true
  renderCollections()
  if (!state.loaded) renderSlots()
  try {
    const [rooms, students, reservations] = await Promise.all(['rooms', 'students', 'reservations'].map(path => api(path)))
    if (request !== dataRequest) return
    Object.assign(state, { rooms, students, reservations, loaded: true })
    setOptions(roomSelect, rooms, 'Choisir une salle', 'Aucune salle disponible', selection.roomId ?? roomSelect.value)
    $('load-error').hidden = true
  } catch (error) {
    if (request !== dataRequest) return
    if (!state.loaded) {
      setOptions(roomSelect, [], '', 'Salles indisponibles', '')
    }
    $('load-error-text').textContent = error.message
    $('load-error').hidden = false
  } finally {
    if (request === dataRequest) {
      state.loading = false
      $('retry-data').disabled = false
      renderCollections()
      await refreshAvailability()
    }
  }
}

function isOwnSlot (time) {
  const current = state.editing
  return current?.roomId === roomSelect.value && current.date === dateInput.value && current.timeSlot === time
}

function syncBookingForm () {
  roomSelect.disabled = state.bookingBusy || !state.rooms.length
  dateInput.disabled = state.bookingBusy
  $('booking-cancel').disabled = state.bookingBusy
  bookingShare.disabled = state.bookingBusy
  const sharesBooking = !state.editing && bookingShare.checked
  $('booking-code-field').hidden = !sharesBooking
  bookingCode.disabled = !sharesBooking || state.bookingBusy
  bookingCode.required = sharesBooking
  const selected = slotsList.querySelector(':checked')
  $('booking-submit').disabled = state.bookingBusy || !state.student || !roomSelect.value || !dateInput.validity.valid || !selected || selected.disabled
}

function renderSlots () {
  const slots = state.slots ?? placeholderTimes.map(timeSlot => ({ timeSlot, available: false }))
  slotsList.replaceChildren(...slots.map(({ timeSlot, available }) => {
    const open = state.slots && (available || isOwnSlot(timeSlot))
    const input = node('input')
    input.type = 'radio'
    input.name = 'timeSlot'
    input.value = timeSlot
    input.disabled = !open || state.bookingBusy
    input.checked = Boolean(open && state.selectedTime === timeSlot)
    const tile = node('label', 'slot')
    tile.classList.toggle('is-disabled', input.disabled)
    tile.classList.toggle('is-selected', input.checked)
    tile.classList.toggle('is-occupied', Boolean(state.slots && !open))
    tile.append(input, node('span', '', timeSlot))
    if (state.slots && !open) input.setAttribute('aria-label', `${timeSlot}, occupé`)
    return tile
  }))
  const note = $('availability-note')
  if (state.slotError) {
    note.replaceChildren('Disponibilités indisponibles. ', actionButton('Réessayer', refreshAvailability))
  } else if (!state.loaded) {
    note.textContent = state.loading ? 'Chargement des salles…' : 'Les salles sont indisponibles.'
  } else if (!state.rooms.length) {
    const link = node('a', 'text-link', 'ajoutez une salle')
    link.href = '#gestion'
    note.replaceChildren('Pour afficher les créneaux, ', link, '.')
  } else if (!roomSelect.value || !dateInput.validity.valid) {
    note.textContent = 'Choisissez une salle et une date pour afficher les créneaux.'
  } else if (!state.slots) {
    note.textContent = 'Chargement des créneaux…'
  } else {
    const count = state.slots.filter(slot => slot.available || isOwnSlot(slot.timeSlot)).length
    note.textContent = count ? `${count} ${count === 1 ? 'créneau disponible' : 'créneaux disponibles'}.` : 'Aucun créneau disponible à cette date.'
  }
  syncBookingForm()
}

async function refreshAvailability () {
  availabilityRequest?.abort()
  state.slots = null
  state.slotError = false
  renderSlots()
  if (!roomSelect.value || !dateInput.validity.valid) return
  const controller = new AbortController()
  availabilityRequest = controller
  const query = new URLSearchParams({ date: dateInput.value })
  try {
    const slots = await api(`rooms/${roomSelect.value}/availability?${query}`, { signal: controller.signal })
    if (controller.signal.aborted) return
    state.slots = slots
    if (!state.slots.some(slot => slot.timeSlot === state.selectedTime && (slot.available || isOwnSlot(slot.timeSlot)))) {
      state.selectedTime = ''
    }
  } catch {
    if (controller.signal.aborted) return
    state.slotError = true
  }
  renderSlots()
}

function prepareBooking (booking = null) {
  state.editing = booking
  state.selectedTime = booking?.timeSlot ?? ''
  if (booking) {
    roomSelect.value = booking.roomId
    dateInput.value = booking.date
  }
  bookingShare.checked = false
  bookingCode.value = ''
  $('booking-group').hidden = Boolean(booking)
  $('booking-title').textContent = booking ? 'Modifier la réservation' : 'Réserver une salle'
  $('booking-intro').textContent = booking ? 'Choisissez les nouveaux détails du créneau.' : 'Sélectionnez une salle et un créneau disponible.'
  $('booking-submit').textContent = booking ? 'Enregistrer la modification' : 'Confirmer la réservation'
  $('booking-cancel').hidden = !booking
  setError('booking-error')
  refreshAvailability()
}

function editBooking (booking) {
  if (state.bookingBusy) return
  prepareBooking(booking)
  goTo('creneaux')
}

async function submitBooking (event) {
  event.preventDefault()
  if ($('booking-submit').disabled) return
  const current = state.editing
  const body = { roomId: roomSelect.value, date: dateInput.value, timeSlot: state.selectedTime }
  if (!current && bookingShare.checked) body.joinCode = bookingCode.value
  state.bookingBusy = true
  setError('booking-error')
  renderSlots()
  try {
    await api(current ? `reservations/${current._id}` : 'reservations', { method: current ? 'PUT' : 'POST', body })
    announce(current ? 'Réservation modifiée.' : 'Réservation confirmée.')
    prepareBooking()
    await refreshData()
  } catch (error) {
    if (error.status === 401) setSession(null)
    setError('booking-error', error.message)
    if (error.status === 409 || error.status === 404) await refreshData()
  } finally {
    state.bookingBusy = false
    renderSlots()
  }
}

function dialogInput (name, label, options) {
  const wrapper = node('label', 'field', label)
  const input = node('input')
  Object.assign(input, { name, required: true }, options)
  wrapper.append(input)
  return wrapper
}

function dialogSelect (name, label, options) {
  const wrapper = node('label', 'field', label)
  const select = node('select')
  select.name = name
  select.required = true
  const placeholder = new Option('Sélectionner', '')
  placeholder.disabled = true
  select.append(placeholder, ...options.map(([value, text]) => new Option(text, value)))
  select.value = ''
  wrapper.append(select)
  return wrapper
}

function openDialog ({ title, fields, submit, action, destructive = false, back }) {
  $('dialog-title').textContent = title
  $('dialog-fields').replaceChildren(...fields)
  $('dialog-submit').textContent = submit
  $('dialog-submit').className = `button ${destructive ? 'danger' : 'primary'}`
  $('dialog-cancel').autofocus = destructive
  $('dialog-cancel').onclick = back ?? (() => dialog.close())
  setError('dialog-error')
  dialogAction = action
  if (!dialog.open) dialog.showModal()
  if (destructive) $('dialog-cancel').focus()
  else $('dialog-fields').querySelector('input, select').focus()
}

function openEntityDialog (type, item) {
  const labels = entityLabels[type]
  const name = dialogInput('name', 'Nom', { type: 'text', value: item?.name ?? '', maxLength: 120 })
  const detail = type === 'rooms'
    ? dialogInput('capacity', 'Nombre de places', { type: 'number', value: item?.capacity ?? '', min: 1, max: 1000, step: 1 })
    : dialogInput('email', 'Adresse étudiante', { type: 'email', value: item?.email ?? '', pattern: studentEmailPattern, placeholder: studentEmailPlaceholder, maxLength: 120 })
  openDialog({
    title: item ? labels.edit : labels.create,
    fields: [name, detail],
    submit: 'Enregistrer',
    async action (values) {
      const body = type === 'rooms'
        ? { name: values.get('name'), capacity: Number(values.get('capacity')) }
        : { name: values.get('name'), email: values.get('email') }
      const saved = await api(item ? `${type}/${item._id}` : type, { method: item ? 'PUT' : 'POST', body })
      return { message: labels.saved, selection: !item && type === 'rooms' ? { roomId: saved._id } : {} }
    }
  })
}

function confirmRemoval (type, item) {
  const booking = type === 'reservations'
  openDialog({
    title: booking ? 'Annuler cette réservation ?' : 'Supprimer « ' + item.name + ' » ?',
    fields: [node('p', '', booking ? 'L’annulation libérera ce créneau.' : 'Cette action est définitive.')],
    submit: booking ? 'Oui, annuler' : 'Oui, supprimer',
    destructive: true,
    async action () {
      await api(`${type}/${item._id}`, { method: 'DELETE' })
      if (booking && state.editing?._id === item._id) prepareBooking()
      return { message: booking ? 'Réservation annulée.' : entityLabels[type].deleted }
    }
  })
}

function openJoinDialog (booking, roomName, date) {
  const code = dialogInput('joinCode', 'Code d’invitation', {
    type: 'password', inputMode: 'numeric', pattern: '[0-9]{4}', maxLength: 4, autocomplete: 'off'
  })
  openDialog({
    title: 'Rejoindre la réservation',
    fields: [node('p', '', `${roomName ?? 'Salle'} · ${date} à ${booking.timeSlot}`), node('p', '', `Participation au nom de ${state.student.name}.`), code],
    submit: 'Rejoindre',
    async action (values) {
      await api(`reservations/${booking._id}/join`, {
        method: 'POST',
        body: { joinCode: values.get('joinCode') }
      })
      return { message: 'Vous avez rejoint la réservation.' }
    }
  })
}

function openLoginDialog (address = '') {
  const email = dialogInput('email', 'Adresse étudiante', {
    type: 'email', value: address, placeholder: studentEmailPlaceholder, pattern: studentEmailPattern, autocomplete: 'username', maxLength: 120
  })
  const password = dialogInput('password', 'Mot de passe', { type: 'password', autocomplete: 'current-password', maxLength: 128, required: false })
  openDialog({
    title: 'Connexion étudiante',
    fields: [node('p', '', 'Utilisez votre adresse prenom.nom@edu.devinci.fr. Pour une première connexion, vous pouvez laisser le mot de passe vide.'), email, password],
    submit: 'Se connecter',
    async action (values) {
      const session = await api('auth/login', { method: 'POST', body: Object.fromEntries(values) })
      if (session.registrationRequired) return { next: () => openRegistrationDialog(session.email) }
      setSession(session.student)
      return { message: 'Vous êtes connecté.', refresh: false }
    }
  })
}

function openRegistrationDialog (email) {
  const school = dialogSelect('school', 'École', [['EMLV', 'EMLV'], ['ESILV', 'ESILV']])
  const studyYear = dialogSelect('studyYear', 'Année d’étude', [1, 2, 3, 4, 5].map(year => [year, studyYearLabel(year)]))
  openDialog({
    title: 'Créer votre compte étudiant',
    fields: [node('p', '', email), school, studyYear, node('p', 'field-note', 'Votre mot de passe initial sera 1234.')],
    submit: 'Créer mon compte',
    back: () => openLoginDialog(email),
    async action (values) {
      const body = { email, school: values.get('school'), studyYear: Number(values.get('studyYear')) }
      const { student } = await api('auth/register', { method: 'POST', body })
      setSession(student)
      return { message: 'Votre compte a été créé.' }
    }
  })
}

async function logout () {
  try {
    await api('auth/session', { method: 'DELETE' })
    setSession(null)
    announce('Vous êtes déconnecté.')
    $('login-button').focus()
  } catch (error) {
    announce(error.message)
  }
}

function setDialogBusy (busy) {
  dialogBusy = busy
  dialogForm.querySelectorAll('button, input, select').forEach(element => { element.disabled = busy })
}

async function submitDialog (event) {
  event.preventDefault()
  if (dialogBusy) return
  const values = new FormData(dialogForm)
  setDialogBusy(true)
  setError('dialog-error')
  try {
    const { message, selection, refresh = true, next } = await dialogAction(values)
    if (next) {
      next()
      return
    }
    announce(message)
    if (refresh) await refreshData(selection)
    dialog.close()
    renderRoute(true)
  } catch (error) {
    if (error.status === 401 && state.student) setSession(null)
    setError('dialog-error', error.message)
  } finally {
    setDialogBusy(false)
  }
}

$('dialog-close').addEventListener('click', () => dialog.close())
dialog.addEventListener('cancel', event => { if (dialogBusy) event.preventDefault() })
dialogForm.addEventListener('submit', submitDialog)
document.querySelectorAll('[data-add]').forEach(button => button.addEventListener('click', () => openEntityDialog(button.dataset.add)))
form.addEventListener('submit', submitBooking)
$('booking-cancel').addEventListener('click', () => prepareBooking())
$('new-booking').addEventListener('click', () => {
  if (state.bookingBusy) return
  prepareBooking()
  goTo('creneaux')
})
$('retry-data').addEventListener('click', () => refreshData())
for (const id of ['login-button', 'booking-login']) $(id).addEventListener('click', () => openLoginDialog())
$('logout-button').addEventListener('click', logout)
bookingShare.addEventListener('change', () => { setError('booking-error'); syncBookingForm() })
for (const element of [roomSelect, dateInput]) {
  element.addEventListener('change', () => {
    state.selectedTime = ''
    setError('booking-error')
    refreshAvailability()
  })
}
slotsList.addEventListener('change', event => {
  state.selectedTime = event.target.value
  slotsList.querySelectorAll('.slot').forEach(tile => tile.classList.toggle('is-selected', tile.querySelector('input').checked))
  setError('booking-error')
  syncBookingForm()
})
window.addEventListener('hashchange', () => renderRoute(true))
dateInput.value = today()
setOptions(roomSelect, [], '', 'Chargement…', '')
renderRoute(Boolean(location.hash))
api('auth/session').then(({ student }) => setSession(student)).catch(error => announce(error.message))
refreshData()
