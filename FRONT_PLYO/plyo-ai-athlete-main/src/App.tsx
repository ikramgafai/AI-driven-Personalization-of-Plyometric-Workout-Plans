import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { UserProvider } from "./contexts/UserContext";
import { AuthProvider } from "./contexts/AuthContext";
import { RecommendationProvider } from "./contexts/RecommendationContext";
import { AppLayout } from "./components/layout/AppLayout";
import { RequireAthlete } from "./components/Guard";
import Dashboard from "./pages/Dashboard";
import SubmitPerformance from "./pages/SubmitPerformance";
import MyPlan from "./pages/MyPlan";
import WorkoutHistory from "./pages/WorkoutHistory";
import PerformanceAnalytics from "./pages/PerformanceAnalytics";
import Settings from "./pages/Settings";
import Login from "./pages/Login";
import SignUp from "./pages/SignUp";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <UserProvider>
        <RecommendationProvider>
          <TooltipProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<SignUp />} />
              
              {/* Protected Routes */}
              <Route path="/" element={<AppLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="submit-performance" element={<RequireAthlete><SubmitPerformance /></RequireAthlete>} />
                <Route path="my-plan" element={<MyPlan />} />
                <Route path="history" element={<WorkoutHistory />} />
                <Route path="analytics" element={<PerformanceAnalytics />} />
                <Route path="settings" element={<Settings />} />
              </Route>
              {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
              <Route path="*" element={<NotFound />} />
            </Routes>
          </BrowserRouter>
          </TooltipProvider>
        </RecommendationProvider>
      </UserProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;