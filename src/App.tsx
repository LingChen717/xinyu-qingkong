/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PortalPage from './pages/PortalPage';
import StudentLayout from './components/StudentLayout';
import ChatPage from './pages/Student/ChatPage';
import DiaryPage from './pages/Student/DiaryPage';
import MeditationPage from './pages/Student/MeditationPage';
import DashboardPage from './pages/Admin/DashboardPage';
import StudentRoute from './components/StudentRoute';
import AdminRoute from './components/AdminRoute';
import SuperAdminRoute from './components/SuperAdminRoute';
import DataDashboard from './pages/SuperAdmin/DataDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<PortalPage />} />

        {/* Student Application */}
        <Route path="/student" element={<StudentRoute />}>
          <Route element={<StudentLayout />}>
            <Route index element={<Navigate to="chat" replace />} />
            <Route path="chat" element={<ChatPage />} />
            <Route path="diary" element={<DiaryPage />} />
            <Route path="meditation" element={<MeditationPage />} />
          </Route>
        </Route>

        {/* Admin Application */}
        <Route path="/admin" element={<AdminRoute />}>
          <Route index element={<DashboardPage />} />
        </Route>

        {/* Super Admin Application */}
        <Route path="/superadmin" element={<SuperAdminRoute />}>
          <Route index element={<DataDashboard />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
