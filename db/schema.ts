import { bigint, boolean, index, integer, jsonb, pgTable, primaryKey, text, timestamp } from "drizzle-orm/pg-core";

/* ---------- Better Auth (property names must match its field names) ---------- */

export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Phone sign-ups get a placeholder address (see lib/auth-server.ts); a real one can be added later. */
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  phoneNumber: text("phone_number").unique(),
  phoneNumberVerified: boolean("phone_number_verified"),
  /** "customer" or "staff". Staff open the console (Phase 3). Set by hand, never from a sign-up form. */
  role: text("role").notNull().default("customer"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const session = pgTable(
  "session",
  {
    id: text("id").primaryKey(),
    expiresAt: timestamp("expires_at").notNull(),
    token: text("token").notNull().unique(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
  },
  (t) => [index("session_user_idx").on(t.userId)],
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
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("account_user_idx").on(t.userId)],
);

export const verification = pgTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: timestamp("expires_at").notNull(),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
  },
  (t) => [index("verification_identifier_idx").on(t.identifier)],
);

/** Better Auth's rate-limit counters, kept in the database so every server instance shares them. */
export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

/* ---------- Shop ---------- */

/** One row per order. Items are kept as placed (name, grade, price at the time), so later price changes don't rewrite history. */
export const order = pgTable(
  "order",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    area: text("area").notNull(),
    street: text("street"),
    state: text("state"),
    speed: text("speed").notNull(),
    method: text("method").notNull(),
    items: jsonb("items").notNull(),
    subtotal: integer("subtotal").notNull(),
    delivery: integer("delivery").notNull(),
    total: integer("total").notNull(),
    status: text("status").notNull().default("placed"), // lib/status.ts ORDER_STATUSES
    placedAt: timestamp("placed_at").notNull().defaultNow(),
  },
  (t) => [index("order_user_idx").on(t.userId)],
);

export const savedItem = pgTable(
  "saved_item",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    slug: text("slug").notNull(),
    savedAt: timestamp("saved_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.slug] })],
);

export const repairBooking = pgTable(
  "repair_booking",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").references(() => user.id, { onDelete: "set null" }),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    device: text("device").notNull(),
    problem: text("problem").notNull(),
    price: integer("price").notNull(),
    method: text("method").notNull(),
    address: text("address"),
    day: text("day").notNull(),
    slot: text("slot").notNull(),
    ready: text("ready").notNull(),
    status: text("status").notNull().default("booked"), // lib/status.ts REPAIR_STATUSES
    bookedAt: timestamp("booked_at").notNull().defaultNow(),
  },
  (t) => [index("repair_user_idx").on(t.userId)],
);

/* ---------- Console ---------- */

/** Every status change on an order or a repair, with who made it: the history in the console drawer. */
export const statusEvent = pgTable(
  "status_event",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(), // "order" | "repair"
    refId: text("ref_id").notNull(),
    status: text("status").notNull(),
    note: text("note"),
    byUserId: text("by_user_id").references(() => user.id, { onDelete: "set null" }),
    at: timestamp("at").notNull().defaultNow(),
  },
  (t) => [index("status_event_ref_idx").on(t.kind, t.refId)],
);

/* ---------- Stock ---------- */

/** Shop settings for each listing in lib/data.ts. A product with no row is on sale. */
export const listing = pgTable("listing", {
  slug: text("slug").primaryKey(),
  published: boolean("published").notNull().default(true),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
  byUserId: text("by_user_id").references(() => user.id, { onDelete: "set null" }),
});

/**
 * One physical device. It is checked in the lab (lib/lab.ts), then listed; an order reserves it,
 * and it is sold when delivered. A return sends it back to the lab.
 */
export const unit = pgTable(
  "unit",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    serial: text("serial").notNull().unique(), // IMEI for phones, serial number for laptops
    color: text("color").notNull(),
    storage: text("storage").notNull(),
    grade: text("grade").notNull(), // new | excellent | good
    battery: integer("battery"), // health %, read in the lab
    cost: integer("cost"), // what we paid, naira
    notes: text("notes"),
    checks: jsonb("checks").$type<Record<string, boolean>>().notNull().default({}),
    status: text("status").notNull().default("in_lab"), // lib/units.ts UNIT_STATUSES
    orderId: text("order_id").references(() => order.id, { onDelete: "set null" }),
    checkedAt: timestamp("checked_at"),
    checkedByUserId: text("checked_by_user_id").references(() => user.id, { onDelete: "set null" }),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (t) => [index("unit_stock_idx").on(t.slug, t.status), index("unit_order_idx").on(t.orderId)],
);
