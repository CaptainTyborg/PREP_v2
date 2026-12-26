import type { Express, Request, Response } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import OpenAI from "openai";
import { Question, type User, type PublicUser } from "@shared/schema";
import { buildPaper, findQuestion } from "./questions";
import { startSession } from "./session";
import { hashPassword, verifyPassword, temporaryPassword } from "./password";
import { createLimiter } from "./rate-limit";

const openaiKey = process.env.OPENAI_API_KEY || process.env.AI_INTEGRATIONS_OPENAI_API_KEY;
// "none" is what render.yaml says to enter on Render when there is no key yet
const openai = openaiKey && openaiKey.trim().toLowerCase() !== "none"
  ? new OpenAI({
      apiKey: openaiKey.trim(),
      baseURL: process.env.AI_INTEGRATIONS_OPENAI_BASE_URL || undefined,
    })
  : null;

const AI_MODEL = process.env.AI_MODEL || "gpt-6-luna";

const MINUTE = 60 * 1000;
const loginFailures = createLimiter(10, 15 * MINUTE);
const adminFailures = createLimiter(10, 15 * MINUTE);
const tutorRequests = createLimiter(40, 60 * MINUTE);
const TOO_MANY_ATTEMPTS = "Too many attempts. Please wait 15 minutes and try again.";

function publicUser({ passwordHash, ...user }: User): PublicUser {
  return user;
}

function badRequest(res: Response, err: z.ZodError) {
  return res.status(400).json({
    message: err.errors[0].message,
    field: err.errors[0].path.join('.'),
  });
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  const requireUser = (req: Request, res: Response, next: () => void) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Please log in" });
    }
    next();
  };

  app.get(api.users.me.path, async (req, res) => {
    if (!req.session.userId) return res.json(null);
    try {
      const user = await storage.getUser(req.session.userId);
      res.json(user ? publicUser(user) : null);
    } catch (e) {
      res.json(null);
    }
  });

  app.post(api.users.login.path, async (req, res) => {
    try {
      const input = api.users.login.input.parse(req.body);
      const limitKey = `${req.ip}|${input.email}`;
      if (loginFailures.isBlocked(limitKey)) {
        return res.status(429).json({ message: TOO_MANY_ATTEMPTS });
      }
      const user = await storage.getUserByEmail(input.email);
      if (!(await verifyPassword(input.password, user?.passwordHash)) || !user) {
        loginFailures.hit(limitKey);
        return res.status(401).json({ message: "Incorrect email or password" });
      }
      loginFailures.reset(limitKey);
      await startSession(req, { userId: user.id });
      res.json(publicUser(user));
    } catch (err) {
      if (err instanceof z.ZodError) return badRequest(res, err);
      console.error("Login error:", err);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.users.register.path, async (req, res) => {
    const taken = { message: "An account with this email already exists. Please sign in.", field: "email" };
    try {
      const input = api.users.register.input.parse(req.body);
      if (await storage.getUserByEmail(input.email)) return res.status(400).json(taken);
      const user = await storage.createUser({
        email: input.email,
        name: input.name,
        passwordHash: await hashPassword(input.password),
        targetScore: 300,
        preferredSubjects: ["Use of English", "Mathematics", "Physics", "Chemistry"]
      });
      await startSession(req, { userId: user.id });
      res.status(201).json(publicUser(user));
    } catch (err: any) {
      if (err instanceof z.ZodError) return badRequest(res, err);
      // Two sign-ups with the same email at the same moment
      if ((err?.code ?? err?.cause?.code) === "23505") return res.status(400).json(taken);
      console.error("Register error:", err);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.users.changePassword.path, requireUser, async (req, res) => {
    try {
      const input = api.users.changePassword.input.parse(req.body);
      const limitKey = `change|${req.session.userId}`;
      if (loginFailures.isBlocked(limitKey)) {
        return res.status(429).json({ message: TOO_MANY_ATTEMPTS });
      }
      const user = await storage.getUser(req.session.userId!);
      if (!(await verifyPassword(input.currentPassword, user?.passwordHash)) || !user) {
        loginFailures.hit(limitKey);
        return res.status(400).json({ message: "Current password is incorrect", field: "currentPassword" });
      }
      await storage.setPassword(user.id, await hashPassword(input.newPassword), req.sessionID);
      res.json({ ok: true });
    } catch (err) {
      if (err instanceof z.ZodError) return badRequest(res, err);
      console.error("Change password error:", err);
      res.status(500).json({ message: "Internal Server Error" });
    }
  });

  app.post(api.users.logout.path, async (req, res) => {
    await startSession(req, { userId: undefined });
    res.json({ ok: true });
  });

  app.patch(api.users.update.path, requireUser, async (req, res) => {
    try {
      const input = api.users.update.input.parse(req.body);
      const user = await storage.updateUser(req.session.userId!, input);
      res.json(publicUser(user));
    } catch (err) {
      res.status(400).json({ message: "Failed to update user" });
    }
  });

  app.get(api.attempts.list.path, requireUser, async (req, res) => {
    const attempts = await storage.getAttempts(req.session.userId!);
    res.json(attempts);
  });

  app.get(api.attempts.get.path, requireUser, async (req, res) => {
    const attempt = await storage.getAttempt(Number(req.params.id));
    if (!attempt || attempt.userId !== req.session.userId) {
      return res.status(404).json({ message: "Attempt not found" });
    }
    res.json(attempt);
  });

  app.post(api.attempts.create.path, requireUser, async (req, res) => {
    try {
      const input = api.attempts.create.input.parse(req.body);
      const attempt = await storage.createAttempt({ ...input, userId: req.session.userId! });
      res.status(201).json(attempt);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({
          message: err.errors[0].message,
          field: err.errors[0].path.join('.'),
        });
      }
      console.error("Save attempt error:", err);
      res.status(500).json({ message: "Internal error" });
    }
  });

  app.post(api.questions.generate.path, async (req, res) => {
    try {
      const { subjects } = api.questions.generate.input.parse(req.body);
      const response: Record<string, Question[]> = {};
      
      for (const subject of subjects) {
        response[subject] = buildPaper(subject);
      }

      res.json(response);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: "Invalid subjects format" });
      }
      console.error("Generate questions error:", err);
      res.status(500).json({ message: "Internal Error" });
    }
  });

  app.post(api.ai.tutor.path, requireUser, async (req, res) => {
    if (!openai) {
      return res.status(503).json({ message: "AI tutor is not configured" });
    }
    const tutorKey = String(req.session.userId);
    if (tutorRequests.isBlocked(tutorKey)) {
      return res.status(429).json({ message: "AI tutor limit reached. Try again in an hour." });
    }
    try {
      const input = api.ai.tutor.input.parse(req.body);
      const question = findQuestion(input.question.subject, input.question.id);
      if (!question) return res.status(404).json({ message: "Question not found" });
      const selectedAnswer = /^[A-D]$/.test(input.selectedAnswer) ? input.selectedAnswer : "no answer";
      tutorRequests.hit(tutorKey);
      
      const prompt = `You are a friendly, encouraging AI tutor helping a student prepare for the JAMB UTME exam. 
The student was asked the following question in ${question.subject}:
"${question.question}"
${question.passage ? `\nThe question is based on this passage:\n${question.passage.text}\n` : ""}
Options:
A: ${question.options.A}
B: ${question.options.B}
C: ${question.options.C}
D: ${question.options.D}

The correct answer is ${question.correct_answer}.
The student selected ${selectedAnswer}.

Explain why the correct answer is right, and why the student's selected answer is wrong (if it is wrong). Keep it concise, clear, and encouraging.`;

      const aiResponse = await openai.chat.completions.create({
        model: AI_MODEL,
        reasoning_effort: "none", // quick and cheap; these are short explanations
        max_completion_tokens: 600,
        messages: [
          { role: "system", content: "You are a helpful JAMB UTME prep tutor. Your students are teenagers, so keep every answer age-appropriate and about the question. Write plain text without Markdown or LaTeX." },
          { role: "user", content: prompt }
        ]
      });

      const explanation = aiResponse.choices[0]?.message.content;
      if (!explanation) throw new Error("The AI returned an empty answer");
      res.json({ explanation });
    } catch (err) {
      console.error("AI Error:", err instanceof Error ? err.message : err);
      res.status(500).json({ message: "Failed to generate AI explanation" });
    }
  });

  // ── Admin ────────────────────────────────────────────────────────────────
  const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "admin";
  const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;
  if (!ADMIN_PASSWORD) {
    console.warn("WARNING: ADMIN_PASSWORD is not set. Admin login is disabled.");
  }

  const requireAdmin = (req: Request, res: Response, next: () => void) => {
    if (!req.session.isAdmin) {
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  app.get(api.admin.me.path, (req, res) => {
    res.json({ isAdmin: !!req.session.isAdmin });
  });

  app.post(api.admin.login.path, async (req, res) => {
    const { username, password } = req.body ?? {};
    const limitKey = req.ip ?? "unknown";
    if (adminFailures.isBlocked(limitKey)) {
      return res.status(429).json({ message: TOO_MANY_ATTEMPTS });
    }
    if (ADMIN_PASSWORD && username === ADMIN_USERNAME && password === ADMIN_PASSWORD) {
      await startSession(req, { isAdmin: true });
      return res.json({ ok: true });
    }
    adminFailures.hit(limitKey);
    return res.status(401).json({ message: "Invalid admin credentials" });
  });

  app.post(api.admin.logout.path, async (req, res) => {
    await startSession(req, { isAdmin: false });
    res.json({ ok: true });
  });

  app.get(api.admin.students.path, requireAdmin, async (req, res) => {
    try {
      const progress = await storage.getAllStudentsProgress();
      res.json(progress);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch student data" });
    }
  });

  app.post(api.admin.resetPassword.path, requireAdmin, async (req, res) => {
    const password = temporaryPassword();
    const found = await storage.setPassword(Number(req.params.userId), await hashPassword(password));
    if (!found) return res.status(404).json({ message: "Student not found" });
    res.json({ temporaryPassword: password });
  });

  app.get(api.admin.studentAttempts.path, requireAdmin, async (req, res) => {
    try {
      const userId = Number(req.params.userId);
      const attempts = await storage.getAttempts(userId);
      res.json(attempts);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch student attempts" });
    }
  });

  app.get(api.leaderboard.get.path, async (req, res) => {
    try {
      const leaderboard = await storage.getLeaderboard(50);
      res.json(leaderboard);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch leaderboard" });
    }
  });

  return httpServer;
}
