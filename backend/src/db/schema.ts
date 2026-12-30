import { relations } from "drizzle-orm";
import { boolean, index, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

// this defines the PostgreSQL - (applications - main)
// Existing Job Journal tables
export const applications = pgTable("applications", {
    id: serial("id").primaryKey(),
    company: text("company").notNull(),
    role: text("role").notNull(),
    jobDescription: text("job_description").notNull(),
    currentStage: text("current_stage").notNull().default("applied"),
    dateApplied: timestamp("date_applied").notNull().defaultNow(),
    platform: text("platform"),
    jobUrl: text("job_url"),
    jobType: text("job_type"),
    degree: text("degree"),
    minYears: integer("min_years"),
    // Who owns this application. null only for rows from before accounts
    // existed, until they're claimed
    userId: text("user_id").references(() => user.id),
  }, 
  
  (table) => [index("applications_users_id_idx").on(table.userId)]
);


export const jobRequirements = pgTable("job_requirements", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .references(() => applications.id)
    .notNull(),
  requirement: text("requirements").notNull(),
  source: text("source").notNull().default("manual"),
})

export const stageEvents = pgTable("stage_events", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .references(
      () => applications.id
    )
    .notNull(),
  stage: text("stage").notNull(),
  occurredAt: timestamp("occurred_at").notNull().defaultNow(),
})

export const notes = pgTable("notes", {
  id: serial("id").primaryKey(),
  applicationId: integer("application_id")
    .references(() => applications.id)
    .notNull(),
  body: text("body").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
})

// Better Auth tables
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at")
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (table) => [index("session_userId_idx").on(table.userId)],
);

export const account = pgTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: timestamp("access_token_expires_at"),
    refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
    scope: text("scope"),
    password: text("password"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("account_userId_idx").on(table.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

// Better Auth relations
export const userRelations = relations(user, ({ many }) => ({
  sessions: many(session),
  accounts: many(account),
}));

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}));

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}));

// The last weekly summary of each person. One row per person
export const weeklySummaries = pgTable("weekly_summaries", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  // What the summary was written from, saved as text to tell if anything changed
  facts: text("facts").notNull(),
  summary: text("summary").notNull(),
  writtenAt: timestamp("written_at").notNull(),
});