import { useMemo, useState } from 'react'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
import { useStudents } from '../hooks/useStudents.js'

function StudentsPage () {
  const { students, loading, error, reload } = useStudents()
  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState('card')

  const filteredStudents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return students

    return students.filter((student) => (
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query)
    ))
  }, [students, searchTerm])

  const hasFilters = Boolean(searchTerm.trim())

  return (
    <div className="page-stack">
      <PageHeader
        title="Étudiants"
        subtitle="Consultez l'annuaire des étudiants autorisés à réserver une salle."
      />

      <div className="filter-panel">
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="student-search" className="form-label">
              Rechercher un étudiant
            </label>
            <input
              id="student-search"
              type="search"
              className="form-control"
              placeholder="Nom ou adresse email..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setSearchTerm('')}
              >
                Réinitialiser
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {error ? <AlertBanner message={error} onRetry={reload} /> : null}

      <section aria-labelledby="students-results-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="students-results-heading" className="panel-title">
            Résultats ({filteredStudents.length})
          </h2>
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Chargement des étudiants...</p>
          ) : filteredStudents.length === 0 ? (
            <EmptyState
              title="Aucun étudiant trouvé"
              description={
                hasFilters
                  ? 'Aucun profil ne correspond à votre recherche.'
                  : 'Aucun étudiant n\'est actuellement enregistré.'
              }
            />
          ) : viewMode === 'card' ? (
            <ul className="card-grid">
              {filteredStudents.map((student) => (
                <li key={student._id} className="entity-card">
                  <div className="entity-card-header">
                    <h3 className="entity-card-title">{student.name}</h3>
                  </div>
                  <p className="entity-card-subtitle">{student.email}</p>
                  <p className="entity-card-meta">Identifiant : {student._id}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="visually-hidden">Liste des étudiants</caption>
                <thead>
                  <tr>
                    <th scope="col">Nom</th>
                    <th scope="col">Email</th>
                    <th scope="col">Identifiant</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredStudents.map((student) => (
                    <tr key={student._id}>
                      <td className="cell-strong">{student.name}</td>
                      <td>{student.email}</td>
                      <td className="cell-mono">{student._id}</td>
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

export default StudentsPage
