import { useState } from "react";
import { Redirect } from "wouter";
import { useChangePassword, useUser } from "@/hooks/use-auth";
import { inputClass } from "@/pages/auth";
import { Button } from "@/components/ui/button";

export default function Account() {
  const { data: user, isLoading } = useUser();
  const changePassword = useChangePassword();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  if (isLoading) return null;
  if (!user) return <Redirect to="/login" />;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    changePassword.mutate({ currentPassword, newPassword }, {
      onSuccess: () => { setCurrentPassword(""); setNewPassword(""); },
    });
  };

  return (
    <div className="max-w-xl mx-auto w-full px-4 py-12 space-y-8">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold">My Account</h1>
        <p className="text-muted-foreground mt-2 break-words">{user.name} · {user.email}</p>
      </div>
      <form onSubmit={handleSubmit} className="glass-card rounded-2xl p-6 space-y-5">
        <h2 className="text-xl font-bold">Change Password</h2>
        <div className="space-y-2">
          <label htmlFor="current" className="text-sm font-medium">Current Password</label>
          <input id="current" type="password" required maxLength={128} autoComplete="current-password"
            value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
        </div>
        <div className="space-y-2">
          <label htmlFor="new" className="text-sm font-medium">New Password</label>
          <input id="new" type="password" required minLength={8} maxLength={128} autoComplete="new-password"
            value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
          <p className="text-xs text-muted-foreground">At least 8 characters.</p>
        </div>
        <Button type="submit" size="lg" disabled={changePassword.isPending}>
          {changePassword.isPending ? "Saving..." : "Change Password"}
        </Button>
      </form>
    </div>
  );
}
