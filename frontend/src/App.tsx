"use client"

import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"
import { ProtectedRoute, PublicOnlyRoute } from "@/components/shared/route-guards"
import AuthLayout from "@/layouts/AuthLayout"
import AppLayout from "@/layouts/AppLayout"
import LoginPage from "@/pages/auth/LoginPage"
import RegisterPage from "@/pages/auth/RegisterPage"
import DashboardPage from "@/pages/dashboard/DashboardPage"
import EquipmentPage from "@/pages/equipment/EquipmentPage"
import WorkOrdersPage from "@/pages/work-orders/WorkOrdersPage"
import CalendarPage from "@/pages/calendar/CalendarPage"
import InventoryPage from "@/pages/inventory/InventoryPage"
import ReportsPage from "@/pages/reports/ReportsPage"
import TeamPage from "@/pages/team/TeamPage"
import SettingsPage from "@/pages/settings/SettingsPage"

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route element={<AuthLayout />}>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/equipment" element={<EquipmentPage />} />
                <Route path="/work-orders" element={<WorkOrdersPage />} />
                <Route path="/calendar" element={<CalendarPage />} />
                <Route path="/inventory" element={<InventoryPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  )
}
