import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import type { PublicUser } from "@shared/schema";
import { z } from "zod";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "wouter";

// Helper function to handle response parsing safely
function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw new Error(`Invalid response format for ${label}`);
  }
  return result.data;
}

export function useUser() {
  return useQuery({
    queryKey: [api.users.me.path],
    queryFn: async () => {
      const res = await fetch(api.users.me.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch user");
      const data = await res.json();
      return parseWithLogging(api.users.me.responses[200], data, "users.me");
    },
    retry: false,
  });
}

async function postJson(path: string, body: unknown) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    credentials: "include",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || "Something went wrong. Please try again.");
  return data;
}

function useSignIn<T>(path: string, failTitle: string, greeting: (user: PublicUser) => string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [, setLocation] = useLocation();

  return useMutation({
    mutationFn: (credentials: T): Promise<PublicUser> => postJson(path, credentials),
    onSuccess: (user) => {
      // Drop anything cached for a previous user of this browser
      queryClient.removeQueries({ queryKey: [api.attempts.list.path] });
      queryClient.removeQueries({ queryKey: [api.attempts.get.path] });
      queryClient.setQueryData([api.users.me.path], user);
      toast({ title: greeting(user) });
      setLocation("/dashboard");
    },
    onError: (error: Error) => {
      toast({ title: failTitle, description: error.message, variant: "destructive" });
    },
  });
}

export function useLogin() {
  return useSignIn<z.input<typeof api.users.login.input>>(
    api.users.login.path, "Sign in failed", (u) => `Welcome back, ${u.name}!`,
  );
}

export function useRegister() {
  return useSignIn<z.input<typeof api.users.register.input>>(
    api.users.register.path, "Could not create account", (u) => `Welcome, ${u.name}!`,
  );
}

export function useChangePassword() {
  const { toast } = useToast();
  return useMutation({
    mutationFn: (input: z.input<typeof api.users.changePassword.input>) =>
      postJson(api.users.changePassword.path, input),
    onSuccess: () => {
      toast({ title: "Password changed", description: "Other devices have been signed out." });
    },
    onError: (error: Error) => {
      toast({ title: "Password not changed", description: error.message, variant: "destructive" });
    },
  });
}
