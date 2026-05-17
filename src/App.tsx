import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './auth/ProtectedRoute'
import PublicOnly from './auth/PublicOnly'
import AchievementsPanel from './components/dashboard/AchievementsPanel'
import AISuggestionsPanel from './components/dashboard/AISuggestionsPanel'
import DailyGoalsPanel from './components/dashboard/DailyGoalsPanel'
import DashboardLayout from './components/dashboard/DashboardLayout'
import StatsRow from './components/dashboard/StatsRow'
import StudyCalendar from './components/dashboard/StudyCalendar'
import TrendsPanel from './components/dashboard/TrendsPanel'
import ChatPage from './pages/ChatPage'
import GoalsPage from './pages/GoalsPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/$/, '') || '/'

function Dashboard() {
  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6">
        <StatsRow />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <StudyCalendar />
          <AchievementsPanel />
          <DailyGoalsPanel />
          <AISuggestionsPanel />
          <div className="lg:col-span-2">
            <TrendsPanel />
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}

function App() {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          path="/register"
          element={
            <PublicOnly>
              <RegisterPage />
            </PublicOnly>
          }
        />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/goals"
          element={
            <ProtectedRoute>
              <GoalsPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}

export default App
