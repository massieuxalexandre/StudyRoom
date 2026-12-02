import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'

function NotFoundPage () {
  return (
    <div className="page-stack">
      <PageHeader
        title="Page not found"
        subtitle="The requested URL does not match any view in the StudyRoom application."
      />

      <section className="surface-panel">
        <div className="panel-body">
          <p className="not-found-text">
            Error 404: you can return to Home to continue navigating.
          </p>
          <Link to="/" className="btn btn-primary">
            Back to Home
          </Link>
        </div>
      </section>
    </div>
  )
}

export default NotFoundPage
