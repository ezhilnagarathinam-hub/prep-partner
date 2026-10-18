import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AdminProtectedRoute } from "@/components/AdminProtectedRoute";
import Dashboard from "./pages/Dashboard";
import StudentPortal from "./pages/StudentPortal";
import Students from "./pages/Students";
import TestPlatform from "./pages/TestPlatform";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import CalendarPage from "./pages/CalendarPage";
import AdminDashboard from "./pages/AdminDashboard";
import AdminExamConfig from "./pages/AdminExamConfig";
import AdminPPMManagement from "./pages/AdminPPMManagement";
import AdminStudentView from "./pages/AdminStudentView";
import AdminMessages from "./pages/AdminMessages";
import Auth from "./pages/Auth";
import Messages from "./pages/Messages";
import PMExamConfig from "./pages/PMExamConfig";
import NotFound from "./pages/NotFound";
import { SharedExamConfigSync } from "@/components/SharedExamConfigSync";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <SharedExamConfigSync />
          <Routes>
            <Route path="/auth" element={<Auth />} />
            {/* Prep Manager routes */}
            <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
            <Route path="/student/:id" element={<ProtectedRoute><StudentPortal /></ProtectedRoute>} />
            <Route path="/students" element={<ProtectedRoute><Students /></ProtectedRoute>} />
            <Route path="/test-platform" element={<ProtectedRoute><TestPlatform /></ProtectedRoute>} />
            <Route path="/reports" element={<ProtectedRoute><Reports /></ProtectedRoute>} />
            <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
            <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
            <Route path="/settings/exam-config" element={<ProtectedRoute><PMExamConfig /></ProtectedRoute>} />
            {/* Admin routes - separate portal */}
            <Route path="/admin" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} />
            <Route path="/admin/exam-config" element={<AdminProtectedRoute><AdminExamConfig /></AdminProtectedRoute>} />
            <Route path="/admin/ppm-overview" element={<AdminProtectedRoute><AdminPPMManagement /></AdminProtectedRoute>} />
            <Route path="/admin/student/:id" element={<AdminProtectedRoute><AdminStudentView /></AdminProtectedRoute>} />
            <Route path="/admin/messages" element={<AdminProtectedRoute><AdminMessages /></AdminProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
