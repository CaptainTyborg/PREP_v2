import type { Express, Request } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { randomBytes } from "crypto";
import { pool } from "./db";

declare module "express-session" {
  interface SessionData {
    userId?: number;
    isAdmin?: boolean;
  }
}

export function setupSession(app: Express) {
  let secret = process.env.SESSION_SECRET;
  if (!secret) {
    console.warn(
      "WARNING: SESSION_SECRET is not set. Using a temporary one; everyone will be logged out on each restart.",
    );
    secret = randomBytes(32).toString("hex");
  }

  // Hosts like Render terminate HTTPS at a proxy in front of the app
  app.set("trust proxy", 1);

  const PgStore = connectPgSimple(session);
  app.use(
    "/api",
    session({
      // The "session" table is defined in shared/schema.ts (created by db:push)
      store: new PgStore({ pool }),
      name: "prep.sid",
      secret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: "lax",
        secure: "auto",
        maxAge: 30 * 24 * 60 * 60 * 1000,
      },
    }),
  );
}

/** Issue a fresh session ID on login, keeping any other login already in this browser. */
export function startSession(
  req: Request,
  data: { userId?: number; isAdmin?: boolean },
): Promise<void> {
  const { userId, isAdmin } = req.session;
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      Object.assign(req.session, { userId, isAdmin }, data);
      req.session.save((e) => (e ? reject(e) : resolve()));
    });
  });
}
