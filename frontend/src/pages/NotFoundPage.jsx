import { Link } from 'react-router-dom'
import PageHeader from '../components/PageHeader.jsx'

function NotFoundPage () {
  return (
    <div className="page-stack">
      <PageHeader
        title="Page introuvable"
        subtitle="L'adresse demandée ne correspond à aucune vue de l'application StudyRoom."
      />

      <section className="surface-panel">
        <div className="panel-body">
          <p className="not-found-text">
            Erreur 404 : vous pouvez revenir au tableau de bord pour reprendre la navigation.
          </p>
          <Link to="/" className="btn btn-primary">
            Retour au tableau de bord
          </Link>
        </div>
      </section>
    </div>
  )
}

export default NotFoundPage
