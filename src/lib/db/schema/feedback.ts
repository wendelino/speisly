import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { feedbackStatus, feedbackType } from "./enums";

export const feedback = pgTable("feedback", {
  id: text("id").primaryKey(),
  type: feedbackType("type").notNull().default("feedback"),
  status: feedbackStatus("status").notNull().default("open"),
  message: text("message").notNull(),
  email: text("email"),
  /** Sprache der Seite beim Absenden (src/i18n); NULL bei alten Einträgen */
  locale: varchar("locale", { length: 8 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  handledAt: timestamp("handled_at", { withTimezone: true }),
});
