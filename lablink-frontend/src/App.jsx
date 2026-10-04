import { Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./AuthContext";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import Dashboard from "./pages/Dashboard";
import UserPage from "./pages/UserPage";
import StudentHome from "./pages/student/StudentHome";
import SearchLabs from "./pages/student/SearchLabs";
import Recommendations from "./pages/student/Recommendations";
import MyBookings from "./pages/student/MyBookings";
import StudentProfile from "./pages/student/StudentProfile";
import AdminHome from "./pages/admin/AdminHome";
import ManageLabs from "./pages/admin/ManageLabs";
import AdminBookings from "./pages/admin/AdminBookings";
import ManageUsers from "./pages/admin/ManageUsers";

function ProtectedRoute({ children, requiredRole }) {
  const { token, role } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  if (requiredRole && role !== requiredRole) return <Navigate to="/login" replace />;
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Admin routes */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute requiredRole="ADMIN">
              <Dashboard />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminHome />} />
          <Route path="labs" element={<ManageLabs />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="users" element={<ManageUsers />} />
        </Route>

        {/* Student routes */}
        <Route
          path="/user"
          element={
            <ProtectedRoute requiredRole="STUDENT">
              <UserPage />
            </ProtectedRoute>
          }
        >
          <Route index element={<StudentHome />} />
          <Route path="search" element={<SearchLabs />} />
          <Route path="recommendations" element={<Recommendations />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="profile" element={<StudentProfile />} />
        </Route>

        {/* Legacy redirect */}
        <Route path="/dashboard" element={<Navigate to="/admin" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </AuthProvider>
  );
}
