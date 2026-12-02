import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import GroupCodeBadge from '../components/GroupCodeBadge.jsx'
import PageHeader from '../components/PageHeader.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useReservations } from '../hooks/useReservations.js'
import { useRooms } from '../hooks/useRooms.js'
import { useStudents } from '../hooks/useStudents.js'

function DashboardPage () {
  const { mode, currentStudent } = useRole()
  const isStudentMode = mode === 'student'

  const { rooms, loading: roomsLoading, error: roomsError } = useRooms()
  const { students, loading: studentsLoading, error: studentsError } = useStudents({
    enabled: !isStudentMode
  })
  const { reservations, loading: reservationsLoading, error: reservationsError } = useReservations()

  const roomById = useMemo(
    () => new Map(rooms.map((room) => [room._id, room.name])),
    [rooms]
  )

  const studentById = useMemo(() => {
    const map = new Map(students.map((student) => [student._id, student.name]))
    if (currentStudent?._id) {
      map.set(currentStudent._id, currentStudent.name)
    }
    return map
  }, [students, currentStudent])

  const visibleReservations = useMemo(() => {
    if (!isStudentMode) return reservations
    if (!currentStudent?._id) return []
    return reservations.filter((reservation) => reservation.studentId === currentStudent._id)
  }, [reservations, isStudentMode, currentStudent])

  const recentReservations = useMemo(
    () => visibleReservations.slice(0, 5),
    [visibleReservations]
  )

  const combinedError = roomsError || (!isStudentMode ? studentsError : null) || reservationsError

  return (
    <div className="page-stack">
      <PageHeader
        title="Home"
        subtitle={
          isStudentMode
            ? `Welcome ${currentStudent?.name || ''}: browse study rooms and track your reservations.`
            : 'Overview of study rooms, students, and reservations.'
        }
      />

      {combinedError ? <AlertBanner message={combinedError} /> : null}

      <section aria-labelledby="stats-heading">
        <h2 id="stats-heading" className="section-title">Key metrics</h2>
        <div className={isStudentMode ? 'stats-grid stats-grid--2' : 'stats-grid'}>
          <div className="stat-card">
            <span className="stat-label">Study rooms</span>
            <p className="stat-value">{roomsLoading ? '...' : rooms.length}</p>
            <Link to="/rooms" className="stat-link">View rooms</Link>
          </div>

          {!isStudentMode ? (
            <div className="stat-card">
              <span className="stat-label">Students</span>
              <p className="stat-value">{studentsLoading ? '...' : students.length}</p>
              <Link to="/students" className="stat-link">View students</Link>
            </div>
          ) : null}

          <div className="stat-card">
            <span className="stat-label">
              {isStudentMode ? 'My reservations' : 'Reservations'}
            </span>
            <p className="stat-value">
              {reservationsLoading ? '...' : visibleReservations.length}
            </p>
            <Link to="/reservations" className="stat-link">
              {isStudentMode ? 'Manage reservations' : 'View reservations'}
            </Link>
          </div>
        </div>
      </section>

      <section aria-labelledby="recent-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="recent-heading" className="panel-title">Recent reservations</h2>
          <Link to="/reservations" className="text-link">View all</Link>
        </div>
        <div className="panel-body">
          {reservationsLoading ? (
            <p className="loading-text">Loading reservations...</p>
          ) : recentReservations.length === 0 ? (
            <EmptyState
              title="No reservations yet"
              description={
                isStudentMode
                  ? 'Your upcoming reservations will appear here once created.'
                  : 'Reservations will appear here once created.'
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="visually-hidden">Overview of recent reservations</caption>
                <thead>
                  <tr>
                    <th scope="col">Room</th>
                    <th scope="col">Student</th>
                    <th scope="col">Date</th>
                    <th scope="col">Time slot</th>
                    <th scope="col">Mode / Code</th>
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
                      <td>{reservation.timeSlot}</td>
                      <td>
                        {reservation.isGroup && reservation.groupCode ? (
                          <GroupCodeBadge groupCode={reservation.groupCode} />
                        ) : reservation.isGroup ? (
                          'Group'
                        ) : (
                          'Solo'
                        )}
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
