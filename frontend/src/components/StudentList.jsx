import PropTypes from 'prop-types'
import ResourceList from './ResourceList.jsx'

const STUDENT_COLUMNS = [
  {
    key: 'name',
    header: 'Name',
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
    header: 'ID',
    cellClassName: 'cell-mono',
    render: (student) => student._id
  }
]

function StudentList ({ students, onEdit, onDelete, disabled = false }) {
  return (
    <ResourceList
      items={students}
      caption="List of students"
      columns={STUDENT_COLUMNS}
      onEdit={onEdit}
      onDelete={onDelete}
      getItemLabel={(student) => `student ${student.name}`}
      disabled={disabled}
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
  onEdit: PropTypes.func.isRequired,
  onDelete: PropTypes.func.isRequired,
  disabled: PropTypes.bool
}

export default StudentList
