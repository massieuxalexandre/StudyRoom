import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import AlertBanner from '../components/AlertBanner.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import EmptyState from '../components/EmptyState.jsx'
import PageHeader from '../components/PageHeader.jsx'
import StudentForm from '../components/StudentForm.jsx'
import StudentList from '../components/StudentList.jsx'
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
          title="Students"
          subtitle="Access restricted to administrators."
        />

        <section className="surface-panel" aria-labelledby="students-restricted-heading">
          <div className="panel-header">
            <h2 id="students-restricted-heading" className="panel-title">
              Administration Only
            </h2>
          </div>
          <div className="panel-body">
            <p className="not-found-text">
              Viewing and managing the student directory is restricted to administrators.
              You can return to Home or switch to Admin view.
            </p>
            <div className="restricted-panel-actions">
              <Link to="/" className="btn btn-primary">
                Back to Home
              </Link>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setMode('admin')}
              >
                Switch to Admin mode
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
        setStatusMessage(`Profile for "${payload.name}" has been updated.`)
      } else {
        await createStudent(payload)
        setStatusMessage(`Student "${payload.name}" has been added.`)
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
      setStatusMessage(`Student "${targetStudent.name}" has been deleted.`)
    } catch (err) {
      setDeletingStudent(null)
      setActionError(formatApiErrorMessage(err))
      clearError()
    }
  }

  return (
    <div className="page-stack">
      <PageHeader
        title="Students"
        subtitle="Browse and manage the directory of students authorized to reserve a room."
        actions={(
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleOpenCreate}
          >
            + Add student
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
              Search students
            </label>
            <input
              id="student-search"
              type="search"
              className="form-control"
              placeholder="Name or email address..."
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
                Reset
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
            Results ({filteredStudents.length})
          </h2>
        </div>

        <div className="panel-body">
          {loading ? (
            <p className="loading-text">Loading students...</p>
          ) : filteredStudents.length === 0 ? (
            <EmptyState
              title="No students found"
              description={
                hasFilters
                  ? 'No profile matches your search.'
                  : 'No students are currently registered.'
              }
            />
          ) : (
            <StudentList
              students={filteredStudents}
              onEdit={handleOpenEdit}
              onDelete={setDeletingStudent}
              disabled={mutating}
            />
          )}
        </div>
      </section>

      <ConfirmDialog
        isOpen={Boolean(deletingStudent)}
        title="Delete this student?"
        message={
          deletingStudent
            ? `Are you sure you want to delete the profile of "${deletingStudent.name}" (${deletingStudent.email})? This action cannot be undone.`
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
