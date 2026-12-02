import PropTypes from 'prop-types'
import { Outlet } from 'react-router-dom'
import { useRole } from '../context/RoleContext.jsx'
import Header from './Header.jsx'
import StudentAccessPanel from './StudentAccessPanel.jsx'

function Layout ({ children = null }) {
  const { mode, setMode, currentStudent, registerStudent } = useRole()
  const showStudentGate = mode === 'student' && !currentStudent

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>

      <Header />

      <main id="main-content" className="page-container" tabIndex={-1}>
        {showStudentGate ? (
          <StudentAccessPanel
            onRegister={registerStudent}
            onSwitchToAdmin={() => setMode('admin')}
          />
        ) : (
          children || <Outlet />
        )}
      </main>
    </div>
  )
}

Layout.propTypes = {
  children: PropTypes.node
}

export default Layout
