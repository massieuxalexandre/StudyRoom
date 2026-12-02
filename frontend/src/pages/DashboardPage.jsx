import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useApiStatus } from '../hooks/useApiStatus.js'
import { useReservations } from '../hooks/useReservations.js'
import { useRooms } from '../hooks/useRooms.js'
import { useStudents } from '../hooks/useStudents.js'

function DashboardPage () {
  const { online, loading: apiLoading, message: apiMessage } = useApiStatus()
  const { rooms, loading: roomsLoading, error: roomsError } = useRooms()
  const { students, loading: studentsLoading, error: studentsError } = useStudents()
  const { reservations, loading: reservationsLoading, error: reservationsError } = useReservations()

  const roomById = useMemo(
    () => new Map(rooms.map((room) => [room._id, room.name])),
    [rooms]
  )

  const studentById = useMemo(
    () => new Map(students.map((student) => [student._id, student.name])),
    [students]
  )

  const recentReservations = useMemo(
    () => reservations.slice(0, 5),
    [reservations]
  )

  const combinedError = roomsError || studentsError || reservationsError

  let apiLabel = 'Vérification...'
  if (!apiLoading) {
    apiLabel = online ? 'Connectée' : 'Hors ligne'
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Tableau de bord"
        subtitle="Vue d'ensemble de la gestion des salles, étudiants et réservations."
      />

      {combinedError ? <AlertBanner message={combinedError} /> : null}

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="section-title">Indicateurs clés</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">Statut API</span>
            <p className="stat-value stat-value--sm">{apiLabel}</p>
            <p className="stat-meta">{apiMessage}</p>
          </div>

          <div className="stat-card">
            <span className="stat-label">Salles d'étude</span>
            <p className="stat-value">{roomsLoading ? '...' : rooms.length}</p>
            <Link to="/rooms" className="stat-link">Consulter les salles</Link>
          </div>

          <div className="stat-card">
            <span className="stat-label">Étudiants</span>
            <p className="stat-value">{studentsLoading ? '...' : students.length}</p>
            <Link to="/students" className="stat-link">Consulter les étudiants</Link>
          </div>

          <div className="stat-card">
            <span className="stat-label">Réservations</span>
            <p className="stat-value">{reservationsLoading ? '...' : reservations.length}</p>
            <Link to="/reservations" className="stat-link">Consulter les réservations</Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="shortcuts-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="shortcuts-heading" className="panel-title">Accès rapides</h2>
        </div>
        <div className="panel-body">
          <div className="quick-links-grid">
            <Link to="/availability" className="quick-link-card">
              <span className="quick-link-title">Vérifier les disponibilités</span>
              <span className="quick-link-desc">
                Consulter les créneaux libres par salle et par date.
              </span>
            </Link>
            <Link to="/rooms" className="quick-link-card">
              <span className="quick-link-title">Catalogue des salles</span>
              <span className="quick-link-desc">
                Rechercher une salle par nom ou capacité d'accueil.
              </span>
            </Link>
            <Link to="/students" className="quick-link-card">
              <span className="quick-link-title">Annuaire des étudiants</span>
              <span className="quick-link-desc">
                Filtrer la liste des étudiants inscrits.
              </span>
            </Link>
            <Link to="/reservations" className="quick-link-card">
              <span className="quick-link-title">Suivi des réservations</span>
              <span className="quick-link-desc">
                Visualiser les créneaux réservés par salle et étudiant.
              </span>
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="recent-heading" className="panel-title">Dernières réservations</h2>
          <Link to="/reservations" className="text-link">Tout voir</Link>
        </div>
        <div className="panel-body">
          {reservationsLoading ? (
            <p className="loading-text">Chargement des réservations...</p>
          ) : recentReservations.length === 0 ? (
            <EmptyState
              title="Aucune réservation enregistrée"
              description="Les réservations apparaîtront ici dès leur création."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="visually-hidden">Aperçu des dernières réservations</caption>
                <thead>
                  <tr>
                    <th scope="col">Salle</th>
                    <th scope="col">Étudiant</th>
                    <th scope="col">Date</th>
                    <th scope="col">Créneau</th>
                  </tr>
                </thead>
                <tbody>
                  {recentReservations.map((reservation) => (
                    <tr key={reservation._id}>
                      <td className="cell-strong">
                        {roomById.get(reservation.roomId) || reservation.roomId}
                      </td>
                      <td>
                        {studentById.get(reservation.studentId) || reservation.studentId}
                      </td>
                      <td>{reservation.date}</td>
                      <td>
                        <span className="badge badge--violet">{reservation.timeSlot}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

export default DashboardPage
