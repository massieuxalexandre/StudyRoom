import { Link, NavLink } from 'react-router-dom'
import { useRole } from '../context/RoleContext.jsx'

const ADMIN_NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/rooms', label: 'Rooms', end: false },
  { to: '/students', label: 'Students', end: false },
  { to: '/reservations', label: 'Reservations', end: false },
  { to: '/availability', label: 'Availability', end: false }
]

const STUDENT_NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/rooms', label: 'Rooms', end: false },
  { to: '/reservations', label: 'Reservations', end: false },
  { to: '/availability', label: 'Availability', end: false }
]

function Header () {
  const { mode, setMode, currentStudent, logoutStudent } = useRole()
  const navItems = mode === 'admin' ? ADMIN_NAV_ITEMS : STUDENT_NAV_ITEMS

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <div className="header-left">
          <Link to="/" className="brand-link">
            <span className="brand-badge" aria-hidden="true">SR</span>
            <span className="brand-title">StudyRoom</span>
          </Link>

          <nav className="main-nav" aria-label="Main navigation">
            <ul className="nav-list">
              {navItems.map((item) => (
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
          {mode === 'student' && currentStudent ? (
            <div className="header-student-info">
              <span
                className="header-student-email"
                title={`${currentStudent.name} (${currentStudent.email})`}
              >
                {currentStudent.email}
              </span>
              <button
                type="button"
                className="btn btn-secondary btn-xs"
                onClick={logoutStudent}
                aria-label={`Switch student account (${currentStudent.email})`}
              >
                Switch
              </button>
            </div>
          ) : null}

          <div className="role-switcher">
            <span className="role-switcher-label">View:</span>
            <div className="view-toggle" role="group" aria-label="View selector">
              <button
                type="button"
                className={mode === 'student' ? 'view-toggle-btn view-toggle-btn--active' : 'view-toggle-btn'}
                aria-pressed={mode === 'student'}
                onClick={() => setMode('student')}
              >
                Student
              </button>
              <button
                type="button"
                className={mode === 'admin' ? 'view-toggle-btn view-toggle-btn--active' : 'view-toggle-btn'}
                aria-pressed={mode === 'admin'}
                onClick={() => setMode('admin')}
              >
                Admin
              </button>
            </div>
          </div>
        </div>
      </div>
    </header>
  )
}

export default Header
