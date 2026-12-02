import PropTypes from 'prop-types'
import { Outlet } from 'react-router-dom'
import Header from './Header.jsx'

function Layout ({ children = null }) {
  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Aller au contenu principal
      </a>

      <Header />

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
