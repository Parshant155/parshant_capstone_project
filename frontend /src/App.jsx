import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Doctors from './pages/Doctors';
import Appointments from './pages/Appointments';
import Beds from './pages/Beds';
import Laboratory from './pages/Laboratory';
import Billing from './pages/Billing';
import Pharmacy from './pages/Pharmacy';
import Staff from './pages/Staff';
import Reports from './pages/Reports';
import Settings from './pages/Settings';

function Protected() {
  const { user, ready } = useAuth();
  if (!ready) return <div className="flex h-screen items-center justify-center text-slate-500">Loading...</div>;
  return user ? <Layout /> : <Navigate to="/login" replace />;
}

// Role-based access: redirects to the dashboard if the role may not open the page
function Guard({ page, children }) {
  const { can } = useAuth();
  return can(page) ? children : <Navigate to="/dashboard" replace />;
}
const g = (page, el) => <Guard page={page}>{el}</Guard>;

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<Protected />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/patients" element={g('patients', <Patients />)} />
        <Route path="/doctors" element={g('doctors', <Doctors />)} />
        <Route path="/appointments" element={g('appointments', <Appointments />)} />
        <Route path="/beds" element={g('beds', <Beds />)} />
        <Route path="/laboratory" element={g('laboratory', <Laboratory />)} />
        <Route path="/billing" element={g('billing', <Billing />)} />
        <Route path="/pharmacy" element={g('pharmacy', <Pharmacy />)} />
        <Route path="/staff" element={g('staff', <Staff />)} />
        <Route path="/reports" element={g('reports', <Reports />)} />
        <Route path="/settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
