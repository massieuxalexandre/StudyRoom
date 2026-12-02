import PropTypes from 'prop-types'
import { Outlet } from 'react-router-dom'
import { useApiStatus } from '../hooks/useApiStatus.js'
import Header from './Header.jsx'

function Layout ({ children = null }) {
  const { online, loading, message } = useApiStatus()

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>

      <Header
        apiOnline={online}
        apiLoading={loading}
        apiMessage={message}
      />

      <main id="main-content" className="page-container" tabIndex={-1}>
        {children || <Outlet />}
      </main>
    </div>
  )
}

Layout.propTypes = {
  children: PropTypes.node
}

export default Layout
