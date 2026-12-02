import { useMemo, useState } from 'react'
import AlertBanner from '../components/AlertBanner.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
import { useRooms } from '../hooks/useRooms.js'

function RoomsPage () {
  const { rooms, loading, error, reload } = useRooms()
  const [searchTerm, setSearchTerm] = useState('')
  const [minCapacity, setMinCapacity] = useState('')
  const [viewMode, setViewMode] = useState('card')

  const filteredRooms = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    const capacityLimit = minCapacity ? Number.parseInt(minCapacity, 10) : 0

    return rooms.filter((room) => {
      const matchesName = !query || room.name.toLowerCase().includes(query)
      const matchesCapacity = !capacityLimit || room.capacity >= capacityLimit
      return matchesName && matchesCapacity
    })
  }, [rooms, searchTerm, minCapacity])

  const hasFilters = Boolean(searchTerm.trim() || minCapacity)

  function handleReset () {
    setSearchTerm('')
    setMinCapacity('')
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Salles d'étude"
        subtitle="Consultez et filtrez les salles disponibles pour les séances de travail."
      />

      <div className="filter-panel">
        <div className="filter-grid">
          <div className="form-field">
            <label htmlFor="room-search" className="form-label">
              Rechercher une salle
            </label>
            <input
              id="room-search"
              type="search"
              className="form-control"
              placeholder="Nom de salle..."
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
            />
          </div>

          <div className="form-field">
            <label htmlFor="room-min-capacity" className="form-label">
              Capacité minimale
            </label>
            <input
              id="room-min-capacity"
              type="number"
              min="1"
              max="1000"
              className="form-control"
              placeholder="Ex. 6"
              value={minCapacity}
              onChange={(event) => setMinCapacity(event.target.value)}
            />
          </div>

          {hasFilters ? (
            <div className="filter-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={handleReset}
              >
                Réinitialiser
              </button>
            </div>
          ) : null}
        </div>
      </div>

      {error ? <AlertBanner message={error} onRetry={reload} /> : null}

      <section aria-labelledby="rooms-results-heading" className="surface-panel">
        <div className="panel-header">
          <h2 id="rooms-results-heading" className="panel-title">
            Résultats ({filteredRooms.length})
          </h2>
          <ViewToggle viewMode={viewMode} onChange={setViewMode} />
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Chargement des salles...</p>
          ) : filteredRooms.length === 0 ? (
            <EmptyState
              title="Aucune salle trouvée"
              description={
                hasFilters
                  ? 'Essayez de modifier vos critères de recherche.'
                  : 'Aucune salle n\'est actuellement enregistrée.'
              }
            />
          ) : viewMode === 'card' ? (
            <ul className="card-grid">
              {filteredRooms.map((room) => (
                <li key={room._id} className="entity-card">
                  <div className="entity-card-header">
                    <h3 className="entity-card-title">{room.name}</h3>
                    <span className="badge badge--violet">
                      {room.capacity} {room.capacity > 1 ? 'places' : 'place'}
                    </span>
                  </div>
                  <p className="entity-card-meta">Identifiant : {room._id}</p>
                </li>
              ))}
            </ul>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <caption className="visually-hidden">Liste des salles d'étude</caption>
                <thead>
                  <tr>
                    <th scope="col">Nom</th>
                    <th scope="col">Capacité</th>
                    <th scope="col">Identifiant</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRooms.map((room) => (
                    <tr key={room._id}>
                      <td className="cell-strong">{room.name}</td>
                      <td>
                        <span className="badge badge--violet">
                          {room.capacity} {room.capacity > 1 ? 'places' : 'place'}
                        </span>
                      </td>
                      <td className="cell-mono">{room._id}</td>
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

export default RoomsPage
