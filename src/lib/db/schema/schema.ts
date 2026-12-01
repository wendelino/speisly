import {
  type AnyPgColumn,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  real,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from "drizzle-orm/pg-core";
import { ID_LENGTH, timeStampUtils, uuid } from "../utils";
import { dataSource } from "./data-source";
import {
  commentStatus,
  dishTextSource,
  mealChangeField,
  reportReason,
} from "./enums";
import { syncRun } from "./sync-run";

/**
 * Pseudonyme Nutzer des Bewertungssystems. Erkannt werden sie nur am
 * signierten Cookie (src/server/user.ts); `ip_hash` ist eine Notiz zur
 * Missbrauchserkennung und dient nicht der Wiedererkennung.
 */
export const user = pgTable("user", {
  ...uuid,
  ipHash: varchar("ip_hash", { length: 255 }).notNull(),
  ...timeStampUtils,
});

// Mensa table
export const mensa = pgTable("mensa", {
  ...uuid,
  slug: varchar("slug", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 255 }).notNull().unique(),
  /** Sync-Lauf, der die Mensa angelegt hat (null: vor 0009 angelegt) */
  syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
    () => syncRun.id,
    { onDelete: "set null" }
  ),
  ...timeStampUtils,
});
/**
 * Gerichte, eins je Quell-ID. `name`/`subtitle` sind der Text der neuesten
 * Ausgabe (Detailseite, Admin); welcher Text an einem Tag galt,
 * steht in `mensa_meal`.
 */
export const meal = pgTable(
  "meal",
  {
    ...uuid,
    srcId: varchar("src_id", { length: ID_LENGTH }).notNull(),
    dataSourceSlug: varchar("data_source_slug", { length: ID_LENGTH })
      .notNull()
      .references(() => dataSource.slug, { onDelete: "cascade" }),
    name: varchar("name", { length: 255 }).notNull(),
    subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
    imgPath: varchar("img_path", { length: 500 }),
    priceStud: integer("price_stud").notNull(),
    priceWork: integer("price_work").notNull(),
    priceGuest: integer("price_guest").notNull(),
    /** Sync-Lauf, der das Gericht angelegt hat (null: vor 0009 angelegt) */
    syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
      () => syncRun.id,
      { onDelete: "set null" }
    ),
    ...timeStampUtils,
  },
  (t) => [
    index("meal_sync_run_id_idx").on(t.syncRunId),
    // Identität eines Gerichts ist die Quell-ID. Name und Untertitel wechseln
    // je Tag (docs/datenpipeline.md) und stehen deshalb auch in `mensa_meal`.
    uniqueIndex("meal_src_id_unique").on(t.srcId, t.dataSourceSlug),
  ]
);

/** Preise in Cent, wie in `meal` */
export type MealPrices = { stud: number; work: number; guest: number };

/**
 * Änderungen an Gerichten durch den Sync. `prev`/`next`: Text, bei `price`
 * ein `MealPrices`-Objekt, bei `ingredients`/`extras` eine Liste; diese
 * gehören zu einer Ausgabe (`mensa_meal_id`, null nach deren Löschen).
 */
export const mealChange = pgTable(
  "meal_change",
  {
    ...uuid,
    mealId: varchar("meal_id", { length: ID_LENGTH })
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
      () => syncRun.id,
      { onDelete: "set null" }
    ),
    mensaMealId: varchar("mensa_meal_id", { length: ID_LENGTH }).references(
      (): AnyPgColumn => mensaMeal.id,
      { onDelete: "set null" }
    ),
    field: mealChangeField("field").notNull(),
    prev: jsonb("prev").$type<string | string[] | MealPrices>().notNull(),
    next: jsonb("next").$type<string | string[] | MealPrices>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("meal_change_meal_id_idx").on(t.mealId),
    index("meal_change_sync_run_id_idx").on(t.syncRunId),
  ]
);

/**
 * Ausgaben, die der Sync entfernt hat, weil die API sie nicht mehr liefert
 * (die Zeile in `mensa_meal` ist danach weg). `mensa_id` fehlt bei
 * migrierten Altdaten.
 */
export const servingRemoval = pgTable(
  "serving_removal",
  {
    ...uuid,
    mealId: varchar("meal_id", { length: ID_LENGTH })
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    mensaId: varchar("mensa_id", { length: ID_LENGTH }).references(
      () => mensa.id,
      { onDelete: "set null" }
    ),
    date: date("date").notNull(),
    syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
      () => syncRun.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    index("serving_removal_meal_id_idx").on(t.mealId),
    index("serving_removal_sync_run_id_idx").on(t.syncRunId),
  ]
);

// MensaMeal junction table
export const mensaMeal = pgTable(
  "mensa_meal",
  {
    ...uuid,
    mensaId: varchar("mensa_id", { length: ID_LENGTH })
      .notNull()
      .references(() => mensa.id, { onDelete: "cascade" }),
    mealId: varchar("meal_id", { length: ID_LENGTH })
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    date: timestamp("date").notNull(),
    /**
     * Text, unter dem das Gericht an diesem Tag lief. Die API wandelt Name und
     * Untertitel einer Quell-ID je Tag ab (Beilagen, Tagessuppe).
     */
    name: varchar("name", { length: 255 }).notNull(),
    subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
    /** Gerichtsschlüssel des Texts (`dish_text`, src/server/pipeline/dish) */
    dishKey: varchar("dish_key", { length: ID_LENGTH }).notNull(),
    ingredients: text("ingredients").array().notNull().default([]),
    extras: text("extras").array().notNull().default([]),
    /** Sync-Lauf, der die Ausgabe angelegt hat (null: vor 0009 angelegt) */
    syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
      () => syncRun.id,
      { onDelete: "set null" }
    ),
    ...timeStampUtils,
  },
  (table) => [
    index("mensa_meal_sync_run_id_idx").on(table.syncRunId),
    uniqueIndex("mensa_meal_unique_idx").on(
      table.mensaId,
      table.mealId,
      table.date
    ),
    index("mensa_meal_date_idx").on(table.date),
    index("mensa_meal_mensa_id_idx").on(table.mensaId),
    index("mensa_meal_dish_key_idx").on(table.dishKey),
    // Detailseite (neueste Ausgabe) und Angebotshistorie eines Gerichts
    index("mensa_meal_meal_id_date_idx").on(table.mealId, table.date),
  ]
);

/**
 * Welcher Text zu welchem Gerichtsschlüssel gehört: eine Entscheidung je
 * normalisiertem Text, getroffen beim ersten Auftauchen im Sync
 * (src/server/pipeline/dish). Mehrere Texte können denselben Schlüssel haben
 * (Tippfehler, von der KI als gleich erkannt).
 */
export const dishText = pgTable(
  "dish_text",
  {
    /** `meal:<Gericht-ID>` oder `text:<Sammelname>` (pipeline/dish/text.ts) */
    scope: varchar("scope", { length: 64 }).notNull(),
    /** normalisierter Text */
    text: varchar("text", { length: 255 }).notNull(),
    /** Text im Original beim ersten Auftauchen (für KI und Admin) */
    label: varchar("label", { length: 255 }).notNull(),
    dishKey: varchar("dish_key", { length: ID_LENGTH }).notNull(),
    source: dishTextSource("source").notNull(),
    /** Ähnlichkeit zu `matched` (Tippfehler, KI) */
    similarity: real("similarity"),
    /** Text, dessen Schlüssel übernommen wurde */
    matched: varchar("matched", { length: 255 }),
    syncRunId: varchar("sync_run_id", { length: ID_LENGTH }).references(
      () => syncRun.id,
      { onDelete: "set null" }
    ),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.scope, table.text] }),
    index("dish_text_dish_key_idx").on(table.dishKey),
  ]
);

/**
 * Übersetzte Gerichtstexte (src/server/translations, Anleitung:
 * docs/gerichte-uebersetzen.md). Schlüssel ist der exakte Originaltext
 * (gehasht), nicht das Gericht: Dieselbe Übersetzung gilt für jede Ausgabe
 * mit diesem Text, eine neue Sprache braucht keine neue Spalte.
 */
export const dishTranslation = pgTable(
  "dish_translation",
  {
    /** sha256 von `${kind}\n${name}\n${subtitle}` (translations/text.ts) */
    sourceHash: varchar("source_hash", { length: 64 }).notNull(),
    locale: varchar("locale", { length: 8 }).notNull(),
    /** "dish" (Name + Untertitel) oder "extra" (Beilage, subtitle leer) */
    kind: varchar("kind", { length: 8 }).notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    subtitle: varchar("subtitle", { length: 255 }).notNull().default(""),
    /** Modell (AI_TRANSLATE_MODEL) zum Zeitpunkt der Übersetzung */
    model: varchar("model", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.sourceHash, table.locale] })]
);

/**
 * Im Admin zusammengelegte Schlüssel: alter → neuer. Favoriten im Browser
 * kennen noch den alten; /favoriten löst ihn hierüber auf
 * (src/server/queries/favorites.ts).
 */
export const dishKeyAlias = pgTable("dish_key_alias", {
  fromKey: varchar("from_key", { length: ID_LENGTH }).primaryKey(),
  toKey: varchar("to_key", { length: ID_LENGTH }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

/**
 * Bewertungen. Mensa, Tag und Text der Ausgabe stehen in der Bewertung selbst
 * (`mensa_id`, `serving_date`, `rated_name`/`rated_subtitle`): Entfernt der
 * Sync die Ausgabe, weil die API sie nicht mehr liefert, bleibt die Bewertung
 * samt Aufschlüsselung erhalten (`mensa_meal_id` wird dann NULL). Nur mit dem
 * Gericht verschwindet sie.
 *
 * Zusammen gezählt werden Bewertungen mit gleichem `dish_key`
 * (src/server/pipeline/dish/key.ts), nicht mit gleichem Gericht: Unter einer Quell-ID
 * laufen teils verschiedene Gerichte (Tagessuppen). Je Nutzer und Schlüssel
 * gibt es eine Bewertung.
 */
export const mealRating = pgTable(
  "meal_rating",
  {
    ...uuid,
    mealId: varchar("meal_id", { length: ID_LENGTH })
      .notNull()
      .references(() => meal.id, { onDelete: "cascade" }),
    /** bewertete Ausgabe, solange es sie gibt */
    mensaMealId: varchar("mensa_meal_id", { length: ID_LENGTH }).references(
      () => mensaMeal.id,
      { onDelete: "set null" }
    ),
    mensaId: varchar("mensa_id", { length: ID_LENGTH }).references(
      () => mensa.id,
      { onDelete: "set null" }
    ),
    /** Tag der bewerteten Ausgabe (wie `mensa_meal.date`) */
    servingDate: timestamp("serving_date").notNull(),
    /** Text der bewerteten Ausgabe (korrigiert der Sync ihn, auch hier) */
    ratedName: varchar("rated_name", { length: 255 }).notNull(),
    ratedSubtitle: varchar("rated_subtitle", { length: 255 })
      .notNull()
      .default(""),
    /** Gerichtsschlüssel des bewerteten Texts (wie `mensa_meal.dish_key`) */
    dishKey: varchar("dish_key", { length: ID_LENGTH }).notNull(),
    userId: varchar("user_id", { length: ID_LENGTH })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    value: integer("value").notNull(),
    value_price: integer("value_price"),
    value_quantity: integer("value_quantity"),
    value_taste: integer("value_taste"),
    comment: text("comment"),
    /**
     * `approved`: öffentlich (unauffällige Kommentare sofort), `pending`:
     * vom Wortfilter zurückgehalten oder gemeldet, `rejected`: abgelehnt.
     * NULL ohne Kommentar (src/server/ratings.ts)
     */
    commentStatus: commentStatus("comment_status"),
    commentModeratedAt: timestamp("comment_moderated_at", {
      withTimezone: true,
    }),
    /**
     * Sprache der Seite, als der Kommentar geschrieben wurde (src/i18n);
     * NULL bei alten Bewertungen
     */
    commentLocale: varchar("comment_locale", { length: 8 }),
    ...timeStampUtils,
  },
  (table) => [
    uniqueIndex("meal_rating_user_dish_key_idx").on(
      table.userId,
      table.dishKey
    ),
    index("meal_rating_dish_key_idx").on(table.dishKey),
    index("meal_rating_meal_id_idx").on(table.mealId),
    index("meal_rating_comment_status_idx").on(table.commentStatus),
    index("meal_rating_mensa_meal_id_idx").on(table.mensaMealId),
  ]
);

/**
 * „Gefällt mir“ an freigegebenen Kommentaren (eine Bewertung mit Kommentar).
 * Ein Like je Nutzer und Kommentar; eigene Kommentare kann man nicht liken.
 */
export const commentLike = pgTable(
  "comment_like",
  {
    ratingId: varchar("rating_id", { length: ID_LENGTH })
      .notNull()
      .references(() => mealRating.id, { onDelete: "cascade" }),
    userId: varchar("user_id", { length: ID_LENGTH })
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    primaryKey({ columns: [table.ratingId, table.userId] }),
    index("comment_like_user_id_idx").on(table.userId),
  ]
);

/**
 * Meldungen zu Kommentaren (Meldeverfahren nach Art. 16 DSA). Ein gemeldeter
 * Kommentar ist sofort ausgeblendet (Status `pending`), bis ein Admin ihn
 * freigibt oder ablehnt; dabei werden seine offenen Meldungen erledigt.
 * Ohne Bezug zum meldenden Nutzer: Melden geht ohne Cookie-Consent.
 */
export const commentReport = pgTable(
  "comment_report",
  {
    ...uuid,
    ratingId: varchar("rating_id", { length: ID_LENGTH })
      .notNull()
      .references(() => mealRating.id, { onDelete: "cascade" }),
    reason: reportReason("reason").notNull(),
    /** optionale Begründung der meldenden Person */
    note: text("note"),
    /** Sprache der Seite beim Melden (src/i18n); NULL bei alten Meldungen */
    locale: varchar("locale", { length: 8 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  },
  (table) => [
    index("comment_report_rating_id_idx").on(table.ratingId),
    index("comment_report_open_idx").on(table.resolvedAt),
  ]
);

/**
 * Web-Push-Abos für „Favorit morgen auf dem Plan“ (src/server/push.ts).
 * Unabhängig vom Nutzer-Cookie: das Abo selbst ist die Einwilligung. Die
 * Favoriten (Gerichtsschlüssel, src/server/pipeline/dish/key.ts) und die gewählten
 * Mensen (leer = alle) schickt der Browser bei jeder Änderung mit.
 */
export const pushSubscription = pgTable("push_subscription", {
  ...uuid,
  endpoint: text("endpoint").notNull().unique(),
  p256dh: varchar("p256dh", { length: 255 }).notNull(),
  auth: varchar("auth", { length: 255 }).notNull(),
  favorites: varchar("favorites", { length: ID_LENGTH })
    .array()
    .notNull()
    .default([]),
  mensaIds: varchar("mensa_ids", { length: ID_LENGTH })
    .array()
    .notNull()
    .default([]),
  /** Tag (`YYYY-MM-DD`), für den zuletzt benachrichtigt wurde (keine Doppelten) */
  lastNotifiedFor: date("last_notified_for"),
  /** Sprache der Seite beim Abonnieren (src/i18n), darin kommen die Texte */
  locale: varchar("locale", { length: 8 }).notNull().default("de"),
  ...timeStampUtils,
});

/**
 * Web-Push-Abos der Admins für Fehlermeldungen und neue Kommentare
 * (src/server/admin-notify.ts). Eigene Tabelle und eigene Service-Worker-
 * Registrierung (Scope /admin/, src/lib/admin-push-client.ts): Abmelden der
 * Favoriten-Pushes lässt die Admin-Meldungen unberührt und umgekehrt.
 */
export const adminPushSubscription = pgTable("admin_push_subscription", {
  ...uuid,
  endpoint: text("endpoint").notNull().unique(),
  p256dh: varchar("p256dh", { length: 255 }).notNull(),
  auth: varchar("auth", { length: 255 }).notNull(),
  /** `sub` der Admin-Session, die das Abo angelegt hat */
  adminSub: varchar("admin_sub", { length: 255 }).notNull(),
  ...timeStampUtils,
});
