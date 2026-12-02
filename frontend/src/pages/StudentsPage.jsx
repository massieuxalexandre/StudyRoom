import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import StudentForm from '../components/StudentForm.jsx'
import StudentList from '../components/StudentList.jsx'
import ViewToggle from '../components/ViewToggle.jsx'
import { useRole } from '../context/RoleContext.jsx'
import { useStudents } from '../hooks/useStudents.js'
import { formatApiErrorMessage } from '../utils/formValidation.js'

function StudentsPage () {
  const { mode, setMode } = useRole()
  const isAdminMode = mode === 'admin'

  const {
    students,
    loading,
    mutating,
    error,
    reload,
    createStudent,
    updateStudent,
    deleteStudent,
    clearError
  } = useStudents({ enabled: isAdminMode })

  const [searchTerm, setSearchTerm] = useState('')
  const [viewMode, setViewMode] = useState('card')

  const [formOpen, setFormOpen] = useState(false)
  const [editingStudent, setEditingStudent] = useState(null)
  const [formError, setFormError] = useState('')
  const [deletingStudent, setDeletingStudent] = useState(null)
  const [actionError, setActionError] = useState('')
  const [statusMessage, setStatusMessage] = useState('')

  const filteredStudents = useMemo(() => {
    const query = searchTerm.trim().toLowerCase()
    if (!query) return students

    return students.filter((student) => (
      student.name.toLowerCase().includes(query) ||
      student.email.toLowerCase().includes(query)
    ))
  }, [students, searchTerm])

  if (!isAdminMode) {
    return (
      <div className="page-stack">
        <PageHeader
          title="Étudiants"
          subtitle="Accès réservé à l'administration."
        />

        <section className="surface-panel" aria-labelledby="students-restricted-heading">
          <div className="panel-header">
            <h2 id="students-restricted-heading" className="panel-title">
              Annuaire réservé au mode Admin
            </h2>
          </div>
          <div className="panel-body">
            <p className="not-found-text">
              La consultation et la gestion de l'annuaire des étudiants sont réservées à l'administration.
              Vous pouvez revenir à l'accueil ou basculer vers la vue Admin.
            </p>
            <div className="restricted-panel-actions">
              <Link to="/" className="btn btn-primary">
                Retour à l'accueil
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setMode('admin')}
              >
                Passer en mode Admin
              </button>
            </div>
          </div>
        </section>
      </div>
    )
  }

  const hasFilters = Boolean(searchTerm.trim())

  function handleOpenCreate () {
    setEditingStudent(null)
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleOpenEdit (student) {
    setEditingStudent(student)
    setFormError('')
    setActionError('')
    setStatusMessage('')
    clearError()
    setFormOpen(true)
  }

  function handleCloseForm () {
    setFormOpen(false)
    setEditingStudent(null)
    setFormError('')
  }

  async function handleFormSubmit (payload) {
    setFormError('')
    try {
      if (editingStudent) {
        await updateStudent(editingStudent._id, payload)
        setStatusMessage(`Le profil de « ${payload.name} » a été modifié.`)
      } else {
        await createStudent(payload)
        setStatusMessage(`L'étudiant « ${payload.name} » a été ajouté.`)
      }
      handleCloseForm()
    } catch (err) {
      setFormError(formatApiErrorMessage(err))
      clearError()
    }
  }

  async function handleConfirmDelete () {
    if (!deletingStudent) return
    const targetStudent = deletingStudent
    setActionError('')
    setStatusMessage('')
    try {
      await deleteStudent(targetStudent._id)
      if (editingStudent?._id === targetStudent._id) {
        handleCloseForm()
      }
      setDeletingStudent(null)
      setStatusMessage(`L'étudiant « ${targetStudent.name} » a été supprimé.`)
    } catch (err) {
      setDeletingStudent(null)
      setActionError(formatApiErrorMessage(err))
      clearError()
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Étudiants"
        subtitle="Consultez et gérez l'annuaire des étudiants autorisés à réserver une salle."
        actions={(
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
          >
            + Ajouter un étudiant
          </button>
        )}
      />

      {statusMessage ? (
        <AlertBanner
          variant="success"
          message={statusMessage}
          onDismiss={() => setStatusMessage('')}
        />
      ) : null}

      {actionError ? (
        <AlertBanner
          message={actionError}
          onDismiss={() => setActionError('')}
        />
      ) : null}

      {formOpen ? (
        <StudentForm
          key={editingStudent ? editingStudent._id : 'create-student'}
          initialData={editingStudent}
          submitting={mutating}
          submitError={formError || null}
          onClearError={() => setFormError('')}
          onSubmit={handleFormSubmit}
          onCancel={handleCloseForm}
        />
      ) : null}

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

      {error ? (
        <AlertBanner
          message={error}
          onRetry={reload}
          onDismiss={clearError}
        />
      ) : null}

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
          ) : (
            <StudentList
              students={filteredStudents}
              viewMode={viewMode}
              onEdit={handleOpenEdit}
              onDelete={setDeletingStudent}
              disabled={mutating}
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(deletingStudent)}
        title="Supprimer cet étudiant ?"
        message={
          deletingStudent
            ? `Voulez-vous vraiment supprimer le profil de « ${deletingStudent.name} » (${deletingStudent.email}) ? Cette action est irréversible.`
            : ''
        }
        loading={mutating}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingStudent(null)}
      />
    </div>
  )
}

export default StudentsPage
