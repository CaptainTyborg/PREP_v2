import { pgTable, text, serial, integer, json, jsonb, timestamp, varchar, index } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash"), // null until an admin sets one, for accounts made before passwords
  targetScore: integer("target_score").default(300),
  preferredSubjects: jsonb("preferred_subjects").default([]),
  createdAt: timestamp("created_at").defaultNow(),
});

export const attempts = pgTable("attempts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(), // No foreign key constraint for simplicity in mock, or we can add it
  examType: text("exam_type").notNull(), // 'mock' or 'practice'
  subjects: jsonb("subjects").notNull(), // Array of subjects selected
  answers: jsonb("answers").notNull(), // Record<questionId, selectedOption>
  score: integer("score").notNull(), // out of 400
  subjectScores: jsonb("subject_scores").notNull(), // Record<subject, marks out of 100>
  timeTaken: integer("time_taken").notNull(), // In seconds
  createdAt: timestamp("created_at").defaultNow(),
});

// Login sessions, read and written by connect-pg-simple (see server/session.ts)
export const sessions = pgTable("session", {
  sid: varchar("sid").primaryKey(),
  sess: json("sess").notNull(),
  expire: timestamp("expire", { precision: 6 }).notNull(),
}, (table) => [index("IDX_session_expire").on(table.expire)]);

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertAttemptSchema = createInsertSchema(attempts).omit({ id: true, createdAt: true });

// Types
export type User = typeof users.$inferSelect;
export type PublicUser = Omit<User, "passwordHash">; // what the API may send to the browser
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Attempt = typeof attempts.$inferSelect;
export type InsertAttempt = z.infer<typeof insertAttemptSchema>;

/** A text shared by several questions. In a cloze passage the gaps are written (1), (2)... */
export interface Passage {
  id: string;
  title: string;
  text: string;
}

export interface Question {
  id: string;
  subject: string;
  topic: string;
  year: string;
  difficulty: string;
  question: string;
  options: {
    A: string;
    B: string;
    C: string;
    D: string;
  };
  correct_answer: string;
  explanation: string;
  passage?: Passage;
  gap?: number; // the gap in a cloze passage that this question fills
}

export type QuestionSet = Record<string, Question[]>;

export type UpdateUserRequest = Partial<InsertUser>;
