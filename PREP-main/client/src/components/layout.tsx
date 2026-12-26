import { Link, useLocation } from "wouter";
import { useUser } from "@/hooks/use-auth";
import { useAdminStatus } from "@/hooks/use-admin";
import { BookOpen, LogOut, User as UserIcon, Trophy, ShieldCheck } from "lucide-react";
import { Button } from "./ui/button";
import { api } from "@shared/routes";

export function Layout({ children }: { children: React.ReactNode }) {
  const { data: user } = useUser();
  const { data: adminStatus } = useAdminStatus();
  const [location] = useLocation();

  const isExamRoute = location === "/cbt";

  if (isExamRoute) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-primary hover:opacity-80 transition-opacity">
            <BookOpen className="h-6 w-6 text-accent" />
            <span className="font-display font-bold text-xl tracking-tight text-foreground">Prep<span className="text-primary">CBT</span></span>
          </Link>

          <nav className="hidden md:flex items-center gap-6">
            <Link href="/" className={`text-sm font-medium transition-colors hover:text-accent ${location === "/" ? "text-accent" : "text-muted-foreground"}`}>
              Home
            </Link>
            {user && (
              <>
                <Link href="/dashboard" className={`text-sm font-medium transition-colors hover:text-accent ${location === "/dashboard" ? "text-accent" : "text-muted-foreground"}`}>
                  Dashboard
                </Link>
                <Link href="/practice" className={`text-sm font-medium transition-colors hover:text-accent ${location === "/practice" ? "text-accent" : "text-muted-foreground"}`}>
                  Practice
                </Link>
              </>
            )}
            <Link href="/leaderboard" className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-accent ${location === "/leaderboard" ? "text-accent" : "text-muted-foreground"}`}>
              <Trophy className="h-3.5 w-3.5" />
              Leaderboard
            </Link>
            {adminStatus?.isAdmin ? (
              <Link href="/admin" className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-destructive ${location.startsWith("/admin") ? "text-destructive" : "text-muted-foreground"}`}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            ) : (
              <Link href="/admin/login" className={`flex items-center gap-1.5 text-sm font-medium transition-colors hover:text-destructive ${location.startsWith("/admin") ? "text-destructive" : "text-muted-foreground"}`}>
                <ShieldCheck className="h-3.5 w-3.5" />
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-4">
                <Link href="/account" aria-label="My account" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-accent transition-colors">
                  <UserIcon className="h-4 w-4" />
                  <span className="hidden sm:inline max-w-[160px] truncate">{user.name}</span>
                </Link>
                <Button variant="ghost" size="icon" aria-label="Sign out" className="hover:text-destructive hover:bg-destructive/10" onClick={async () => {
                  await fetch(api.users.logout.path, { method: "POST", credentials: "include" });
                  // Full reload so nothing from this user stays cached
                  window.location.href = "/";
                }}>
                  <LogOut className="h-4 w-4" />
                </Button>
              </div>
            ) : (
              <Link href="/login" className="bg-primary hover:bg-primary/90 text-primary-foreground px-5 py-2 rounded-xl text-sm font-semibold transition-all shadow-lg shadow-primary/20 hover:shadow-primary/40 hover:-translate-y-0.5">
                Sign In
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col relative">
        {children}
      </main>

      <footer className="border-t border-border/40 py-8 bg-secondary/50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-accent" />
            <span className="font-display font-semibold text-lg text-muted-foreground">PrepCBT</span>
          </div>
          <p className="text-sm text-muted-foreground">
            © {new Date().getFullYear()} PrepCBT. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
