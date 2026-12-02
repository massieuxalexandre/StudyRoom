import { Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { RoleProvider } from './context/RoleContext.jsx'
import AvailabilityPage from './pages/AvailabilityPage.jsx'
import DashboardPage from './pages/DashboardPage.jsx'
import NotFoundPage from './pages/NotFoundPage.jsx'
import ReservationsPage from './pages/ReservationsPage.jsx'
import RoomsPage from './pages/RoomsPage.jsx'
import StudentsPage from './pages/StudentsPage.jsx'

function App () {
  return (
    <RoleProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/students" element={<StudentsPage />} />
          <Route path="/reservations" element={<ReservationsPage />} />
          <Route path="/availability" element={<AvailabilityPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </RoleProvider>
  )
}

export default App
