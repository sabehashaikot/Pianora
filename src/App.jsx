import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider } from '@/lib/AuthContext';
import ScrollToTop from './components/ScrollToTop';
import ProtectedGate from '@/components/ProtectedGate';
import Layout from '@/components/Layout';
import Home from '@/pages/Home';
import Planner from '@/pages/Planner';
import PracticeMode from '@/pages/PracticeMode';
import Recording from '@/pages/Recording';
import Progress from '@/pages/Progress';
import Community from '@/pages/Community';
import Profile from '@/pages/Profile';
import Onboarding from '@/pages/Onboarding';
import SetupPractice from '@/pages/SetupPractice';
import Login from '@/pages/Login';
import Register from '@/pages/Register';
import ForgotPassword from '@/pages/ForgotPassword';
import ResetPassword from '@/pages/ResetPassword';
import Welcome from '@/pages/Welcome';

function App() {
  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <ScrollToTop />
          <Routes>
            {/* Public auth routes — reachable without authentication */}
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/welcome" element={<Welcome />} />

            {/* Protected app routes */}
            <Route element={<ProtectedGate />}>
              <Route element={<Layout />}>
                <Route path="/" element={<Home />} />
                <Route path="/planner" element={<Planner />} />
                <Route path="/practice" element={<PracticeMode />} />
                <Route path="/recording" element={<Recording />} />
                <Route path="/progress" element={<Progress />} />
                <Route path="/community" element={<Community />} />
                <Route path="/profile" element={<Profile />} />
              </Route>
              <Route path="/onboarding" element={<Onboarding />} />
              <Route path="/setup-practice" element={<SetupPractice />} />
            </Route>

            <Route path="*" element={<PageNotFound />} />
          </Routes>
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App