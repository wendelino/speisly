import { randomBytes } from "node:crypto";
import { timestamp, varchar } from "drizzle-orm/pg-core";

export const ID_LENGTH = 32;

/** Zufällige ID aus `ID_LENGTH` Hex-Zeichen */
export function genId(): string {
  return randomBytes(ID_LENGTH / 2).toString("hex");
}

export const timeStampUtils = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};
export const uuid = {
  id: varchar("id", { length: ID_LENGTH }).primaryKey(),
};
