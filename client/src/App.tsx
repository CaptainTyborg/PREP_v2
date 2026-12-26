import { useEffect } from "react";
import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Layout } from "@/components/layout";
import NotFound from "@/pages/not-found";

import Landing from "@/pages/landing";
import Auth from "@/pages/auth";
import Account from "@/pages/account";
import Dashboard from "@/pages/dashboard";
import PracticeSetup from "@/pages/practice";
import CBTExam from "@/pages/cbt-exam";
import Review from "@/pages/review";
import Leaderboard from "@/pages/leaderboard";
import AdminLogin from "@/pages/admin-login";
import AdminDashboard from "@/pages/admin-dashboard";

function Router() {
  const [location] = useLocation();

  // Open every page at the top instead of keeping the last page's scroll position
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location]);

  return (
    <Switch>
      <Route path="/" component={Landing} />
      <Route path="/login"><Auth mode="login" /></Route>
      <Route path="/register"><Auth mode="register" /></Route>
      <Route path="/account" component={Account} />
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/practice" component={PracticeSetup} />
      <Route path="/cbt" component={CBTExam} />
      <Route path="/review/:attemptId" component={Review} />
      <Route path="/leaderboard" component={Leaderboard} />
      <Route path="/admin/login" component={AdminLogin} />
      <Route path="/admin" component={AdminDashboard} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Layout>
          <Router />
        </Layout>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
