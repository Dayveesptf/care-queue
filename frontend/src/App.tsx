import { Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import AppShell from "./components/AppShell";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import AppointmentsPage from "./pages/AppointmentsPage";
import QueuePage from "./pages/QueuePage";
import MyQueuePage from "./pages/MyQueuePage";
import PatientsPage from "./pages/PatientsPage";
import StaffPage from "./pages/StaffPage";
import ReportsPage from "./pages/ReportsPage";
import NotificationsPage from "./pages/NotificationsPage";
import AuditLogsPage from "./pages/AuditLogsPage";

function AppRoutes() {
  return <Routes>
    <Route path="/login" element={<LoginPage/>}/>
    <Route path="/register" element={<RegisterPage/>}/>
    <Route element={<ProtectedRoute/>}>
      <Route element={<AppShell/>}>
        <Route index element={<DashboardPage/>}/>
        <Route path="/appointments" element={<AppointmentsPage/>}/>
        <Route path="/queue" element={<QueuePage/>}/>
        <Route path="/my-queue" element={<MyQueuePage/>}/>
        <Route path="/patients" element={<PatientsPage/>}/>
        <Route path="/staff" element={<StaffPage/>}/>
        <Route path="/reports" element={<ReportsPage/>}/>
        <Route path="/notifications" element={<NotificationsPage/>}/>
        <Route path="/audit-logs" element={<AuditLogsPage/>}/>
      </Route>
    </Route>
    <Route path="*" element={<Navigate to="/login" replace/>}/>
  </Routes>;
}

export default function App() {
  return <AuthProvider><AppRoutes/></AuthProvider>;
}
