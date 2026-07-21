import {
  pgTable,
  uuid,
  varchar,
  text,
  boolean,
  integer,
  timestamp,
  pgEnum,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { tenants } from "./tenants";
import { users } from "./users";

export const exerciseCategoryEnum = pgEnum("exercise_category", [
  "lower_body",
  "upper_body",
  "core",
  "full_body",
  "other",
]);

export const exercises = pgTable(
  "exercises",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tenantId: uuid("tenant_id").references(() => tenants.id), // nullable → global si null
    createdByUserId: uuid("created_by_user_id").references(() => users.id), // nullable → global si null
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    muscleGroups: varchar("muscle_groups", { length: 500 }),
    category: exerciseCategoryEnum("category"),
    isGlobal: boolean("is_global").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    imageUrl: varchar("image_url", { length: 500 }),
    videoUrl: varchar("video_url", { length: 500 }),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at").notNull().defaultNow(),
    updatedAt: timestamp("updated_at").notNull().defaultNow(),
    deletedAt: timestamp("deleted_at"),
  },
  (table) => [
    // Index partiel pour l'idempotence du seed (AC3) : onConflictDoNothing() requiert une contrainte unique
    uniqueIndex("exercises_global_name_unique")
      .on(table.name)
      .where(sql`${table.isGlobal} = true`),
    // Unicité du nom par tenant (exercices personnalisés)
    uniqueIndex("exercises_tenant_name_unique")
      .on(table.tenantId, table.name)
      .where(sql`${table.isGlobal} = false AND ${table.deletedAt} IS NULL`),
  ],
);

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;
