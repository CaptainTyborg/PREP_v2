import { useState } from "react";
import { Redirect } from "wouter";
import { useLogin, useRegister, useUser } from "@/hooks/use-auth";
import { BookOpen } from "lucide-react";

export const inputClass =
  "w-full px-4 py-3 rounded-xl bg-background border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/10 transition-all outline-none";

export default function Auth({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const { data: user } = useUser();
  const login = useLogin();
  const register = useRegister();
  const isPending = login.isPending || register.isPending;

  if (user) return <Redirect to="/dashboard" />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegister) register.mutate({ name, email, password });
    else login.mutate({ email, password });
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md bg-card border border-border/50 rounded-3xl p-8 shadow-2xl shadow-black/20 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-primary/10 rounded-full blur-3xl -z-10" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl -z-10" />

        <div className="flex justify-center mb-8">
          <div className="h-16 w-16 bg-primary/10 flex items-center justify-center rounded-2xl border border-primary/20">
            <BookOpen className="h-8 w-8 text-accent" />
          </div>
        </div>

        <h2 className="text-3xl font-display font-bold text-center mb-2">
          {isRegister ? "Create Your Account" : "Welcome Back"}
        </h2>
        <p className="text-center text-muted-foreground mb-8">
          {isRegister ? "Save your scores and track your progress." : "Sign in to access your dashboard."}
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">
          {isRegister && (
            <div className="space-y-2">
              <label htmlFor="name" className="text-sm font-medium text-foreground">Full Name</label>
              <input id="name" type="text" required minLength={2} maxLength={80} autoComplete="name"
                value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="email" className="text-sm font-medium text-foreground">Email Address</label>
            <input id="email" type="email" required autoComplete="email"
              value={email} onChange={(e) => setEmail(e.target.value)} className={inputClass}
              placeholder="student@example.com" />
          </div>

          <div className="space-y-2">
            <label htmlFor="password" className="text-sm font-medium text-foreground">Password</label>
            <input id="password" type="password" required minLength={isRegister ? 8 : undefined} maxLength={128}
              autoComplete={isRegister ? "new-password" : "current-password"}
              value={password} onChange={(e) => setPassword(e.target.value)} className={inputClass} />
            <p className="text-xs text-muted-foreground">
              {isRegister ? "At least 8 characters." : "Forgot your password? Ask the site admin to reset it."}
            </p>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full py-4 rounded-xl font-bold bg-gradient-to-r from-primary to-primary/80 text-white shadow-lg shadow-primary/20 hover:shadow-xl hover:shadow-primary/30 hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
          >
            {isPending ? "Please wait..." : isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        {/* Full link, so each form starts empty */}
        <p className="text-center text-sm text-muted-foreground mt-6">
          {isRegister ? "Already have an account? " : "New here? "}
          <a href={isRegister ? "/login" : "/register"} className="text-primary font-semibold hover:underline">
            {isRegister ? "Sign in" : "Create an account"}
          </a>
        </p>
      </div>
    </div>
  );
}
