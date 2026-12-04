import { Routes, Route } from 'react-router-dom'
import { AppShell } from './components/layout/AppShell'
import { AdminShell } from './components/layout/AdminShell'
import { RequireAdmin, RequireAuth } from './components/auth/Guards'
import { MarketingHome } from './pages/MarketingHome'
import { Login } from './pages/Login'
import { Dashboard } from './pages/Dashboard'
import { Contests } from './pages/Contests'
import { ContestDetail } from './pages/ContestDetail'
import { ContestArena } from './pages/ContestArena'
import { Problems } from './pages/Problems'
import { ProblemWorkspace } from './pages/ProblemWorkspace'
import { Training } from './pages/Training'
import { Copilot } from './pages/Copilot'
import { Rankings } from './pages/Rankings'
import { Profile } from './pages/Profile'
import { Messages } from './pages/Messages'
import { MyRegistrations } from './pages/MyRegistrations'
import { MyTeams } from './pages/MyTeams'
import { TeamSquare } from './pages/TeamSquare'
import { AdminOverview } from './pages/admin/AdminOverview'
import { AdminContests } from './pages/admin/AdminContests'
import { AdminProblems } from './pages/admin/AdminProblems'
import { AdminBank } from './pages/admin/AdminBank'
import { AdminRegistrations } from './pages/admin/AdminRegistrations'
import { AdminJudge } from './pages/admin/AdminJudge'
import { AdminUsers } from './pages/admin/AdminUsers'
import { AdminOrgs } from './pages/admin/AdminOrgs'
import { AdminAiAuthor } from './pages/admin/AdminAiAuthor'
import { AdminLogs } from './pages/admin/AdminLogs'
import { AdminSettings } from './pages/admin/AdminSettings'
import { NotFound } from './pages/NotFound'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<MarketingHome />} />
      <Route path="/login" element={<Login />} />

      <Route element={<AppShell />}>
        <Route path="contests" element={<Contests />} />
        <Route path="contests/:id" element={<ContestDetail />} />
        <Route path="problems" element={<Problems />} />
        <Route path="problems/:id" element={<ProblemWorkspace />} />
        <Route path="rankings" element={<Rankings />} />
      </Route>

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="training" element={<Training />} />
        <Route path="copilot" element={<Copilot />} />
        <Route path="profile" element={<Profile />} />
        <Route path="messages" element={<Messages />} />
        <Route path="my-registrations" element={<MyRegistrations />} />
        <Route path="my-teams" element={<MyTeams />} />
        <Route path="team-square" element={<MyTeams />} />
      </Route>

      <Route
        path="contests/:id/arena"
        element={
          <RequireAuth>
            <ContestArena />
          </RequireAuth>
        }
      />

      <Route
        path="admin"
        element={
          <RequireAdmin>
            <AdminShell />
          </RequireAdmin>
        }
      >
        <Route index element={<AdminOverview />} />
        <Route path="contests" element={<AdminContests />} />
        <Route path="problems" element={<AdminProblems />} />
        <Route path="bank" element={<AdminBank />} />
        <Route path="registrations" element={<AdminRegistrations />} />
        <Route path="judge" element={<AdminJudge />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="orgs" element={<AdminOrgs />} />
        <Route path="ai-author" element={<AdminAiAuthor />} />
        <Route path="logs" element={<AdminLogs />} />
        <Route path="settings" element={<AdminSettings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}