import PropTypes from 'prop-types'
import ResourceList from './ResourceList.jsx'

const STUDENT_COLUMNS = [
  {
    key: 'name',
    header: 'Nom',
    cellClassName: 'cell-strong',
    render: (student) => student.name
  },
  {
    key: 'email',
    header: 'Email',
    render: (student) => student.email
  },
  {
    key: 'id',
    header: 'Identifiant',
    cellClassName: 'cell-mono',
    render: (student) => student._id
  }
]

function StudentList ({ students, viewMode, onEdit, onDelete, disabled = false }) {
  return (
    <ResourceList
      items={students}
      viewMode={viewMode}
      caption="Liste des étudiants"
      columns={STUDENT_COLUMNS}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(student) => `l'étudiant ${student.name}`}
      disabled={disabled}
      renderCard={(student) => (
        <>
          <div className="entity-card-header">
            <h3 className="entity-card-title">{student.name}</h3>
          </div>
          <p className="entity-card-subtitle">{student.email}</p>
          <p className="entity-card-meta">Identifiant : {student._id}</p>
        </>
      )}
    />
  )
}

StudentList.propTypes = {
  students: PropTypes.arrayOf(
    PropTypes.shape({
      _id: PropTypes.string.isRequired,
      name: PropTypes.string.isRequired,
      email: PropTypes.string.isRequired
    })
  ).isRequired,
  viewMode: PropTypes.oneOf(['card', 'list']).isRequired,
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default StudentList
