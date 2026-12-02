import { Link, NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'Tableau de bord', end: true },
  { to: '/rooms', label: 'Salles', end: false },
  { to: '/students', label: 'Étudiants', end: false },
  { to: '/reservations', label: 'Réservations', end: false },
  { to: '/availability', label: 'Disponibilités', end: false }
]

function Header () {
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
      </div>
    </header>
  )
}

export default Header
