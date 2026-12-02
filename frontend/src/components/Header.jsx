import PropTypes from 'prop-types'
import { Link, NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Tableau de bord', end: true },
  { to: '/rooms', label: 'Salles', end: false },
  { to: '/students', label: 'Étudiants', end: false },
  { to: '/reservations', label: 'Réservations', end: false },
  { to: '/availability', label: 'Disponibilités', end: false }
]

function Header ({ apiOnline, apiLoading, apiMessage }) {
  let statusClass = 'api-badge'
  let statusLabel = 'Vérification...'

  if (!apiLoading) {
    statusClass = apiOnline ? 'api-badge api-badge--online' : 'api-badge api-badge--offline'
    statusLabel = apiOnline ? 'API connectée' : 'API hors ligne'
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="header-left">
          <Link to="/" className="brand-link">
            <span className="brand-badge" aria-hidden="true">SR</span>
            <span className="brand-title">StudyRoom</span>
          </Link>

          <nav className="main-nav" aria-label="Navigation principale">
            <ul className="nav-list">
              {NAV_ITEMS.map((item) => (
                <li key={item.to} className="nav-item">
                  <NavLink
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      isActive ? 'nav-link nav-link--active' : 'nav-link'
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="header-right">
          <span
            className={statusClass}
            data-testid="api-status"
            title={apiMessage}
          >
            <span className="api-dot" aria-hidden="true" />
            <span>{statusLabel}</span>
          </span>
        </div>
      </div>
    </header>
  )
}

Header.propTypes = {
  apiOnline: PropTypes.bool.isRequired,
  apiLoading: PropTypes.bool.isRequired,
  apiMessage: PropTypes.string.isRequired
}

export default Header
