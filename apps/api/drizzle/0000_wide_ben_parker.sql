CREATE TYPE "public"."subscription_plan" AS ENUM('solo', 'team', 'enterprise');--> statement-breakpoint
CREATE TYPE "public"."subscription_status" AS ENUM('trial', 'active', 'past_due', 'expired', 'tester');--> statement-breakpoint
CREATE TYPE "public"."user_role" AS ENUM('owner', 'member', 'admin');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('male', 'female', 'other', 'not_specified');--> statement-breakpoint
CREATE TYPE "public"."exercise_category" AS ENUM('lower_body', 'upper_body', 'core', 'full_body', 'other');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('draft', 'completed', 'archived');--> statement-breakpoint
CREATE TYPE "public"."test_mode" AS ENUM('single', 'multiple');--> statement-breakpoint
CREATE TYPE "public"."load_type" AS ENUM('light', 'heavy');--> statement-breakpoint
CREATE TABLE "tenants" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"slug" varchar(100) NOT NULL,
	"email" varchar(255) NOT NULL,
	"phone" varchar(30),
	"address" text,
	"logo_url" varchar(500),
	"subscription_status" "subscription_status" DEFAULT 'trial' NOT NULL,
	"subscription_plan" "subscription_plan" DEFAULT 'solo' NOT NULL,
	"trial_ends_at" timestamp,
	"subscription_ends_at" timestamp,
	"stripe_customer_id" varchar(255),
	"stripe_subscription_id" varchar(255),
	"default_formula" varchar(50) DEFAULT 'nuzzo_2024' NOT NULL,
	"max_patients" integer DEFAULT 50 NOT NULL,
	"max_users" integer DEFAULT 1 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "tenants_slug_unique" UNIQUE("slug"),
	CONSTRAINT "tenants_stripe_customer_id_unique" UNIQUE("stripe_customer_id"),
	CONSTRAINT "tenants_stripe_subscription_id_unique" UNIQUE("stripe_subscription_id")
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"email" varchar(255) NOT NULL,
	"password_hash" varchar(255) NOT NULL,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"role" "user_role" DEFAULT 'member' NOT NULL,
	"rpps_number" varchar(20),
	"avatar_url" varchar(500),
	"is_active" boolean DEFAULT true NOT NULL,
	"email_verified_at" timestamp,
	"last_login_at" timestamp,
	"password_reset_token" varchar(255),
	"password_reset_expires_at" timestamp,
	"two_factor_enabled" boolean DEFAULT false NOT NULL,
	"two_factor_secret" varchar(255),
	"preferences" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_rpps_number_unique" UNIQUE("rpps_number")
);
--> statement-breakpoint
CREATE TABLE "patients" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"created_by_user_id" uuid NOT NULL,
	"assigned_to_user_id" uuid,
	"first_name" varchar(100) NOT NULL,
	"last_name" varchar(100) NOT NULL,
	"date_of_birth" date,
	"gender" "gender",
	"email" varchar(255),
	"phone" varchar(30),
	"pathology" text,
	"notes" text,
	"is_archived" boolean DEFAULT false NOT NULL,
	"portal_access_enabled" boolean DEFAULT false NOT NULL,
	"portal_token" varchar(255),
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp,
	CONSTRAINT "patients_portal_token_unique" UNIQUE("portal_token")
);
--> statement-breakpoint
CREATE TABLE "exercises" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid,
	"created_by_user_id" uuid,
	"name" varchar(255) NOT NULL,
	"description" text,
	"muscle_groups" varchar(500),
	"category" "exercise_category",
	"is_global" boolean DEFAULT false NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"image_url" varchar(500),
	"video_url" varchar(500),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	"deleted_at" timestamp
);
--> statement-breakpoint
CREATE TABLE "test_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"patient_id" uuid NOT NULL,
	"exercise_id" uuid NOT NULL,
	"mode" "test_mode" NOT NULL,
	"session_date" date NOT NULL,
	"amplitude_confirmed" boolean DEFAULT false NOT NULL,
	"tempo_confirmed" boolean DEFAULT false NOT NULL,
	"notes" text,
	"status" "session_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "test_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"test_session_id" uuid NOT NULL,
	"order_index" integer NOT NULL,
	"load" numeric(6, 2) NOT NULL,
	"reps" integer NOT NULL,
	"load_type" "load_type" DEFAULT 'light' NOT NULL,
	"notes" varchar(500),
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "test_entries_session_order_unique" UNIQUE("test_session_id","order_index")
);
--> statement-breakpoint
CREATE TABLE "calculation_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"test_session_id" uuid NOT NULL,
	"mode" "test_mode" NOT NULL,
	"one_rm" numeric(6, 2) NOT NULL,
	"one_rm_rounded" numeric(6, 2) NOT NULL,
	"percent_one_rm" numeric(5, 2),
	"slope" numeric(10, 6),
	"intercept" numeric(10, 6),
	"r_squared" numeric(5, 4),
	"calculated_at" timestamp DEFAULT now() NOT NULL,
	"formula_version" varchar(50) DEFAULT 'nuzzo_2024' NOT NULL,
	CONSTRAINT "calculation_results_test_session_id_unique" UNIQUE("test_session_id")
);
--> statement-breakpoint
CREATE TABLE "training_zones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"calculation_result_id" uuid NOT NULL,
	"name" varchar(100) NOT NULL,
	"min_percent_one_rm" numeric(5, 2),
	"max_percent_one_rm" numeric(5, 2),
	"min_load" numeric(6, 2) NOT NULL,
	"max_load" numeric(6, 2),
	"reference" varchar(255)
);
--> statement-breakpoint
CREATE TABLE "target_loads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"calculation_result_id" uuid NOT NULL,
	"target_reps" integer NOT NULL,
	"rer" integer NOT NULL,
	"effective_reps" integer NOT NULL,
	"percent_one_rm" numeric(5, 2),
	"target_load" numeric(6, 2) NOT NULL,
	"target_load_rounded" numeric(6, 2) NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tenant_id" uuid,
	"user_id" uuid,
	"action" varchar(100) NOT NULL,
	"resource_type" varchar(50) NOT NULL,
	"resource_id" uuid,
	"metadata" jsonb,
	"ip_address" "inet",
	"user_agent" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "patients" ADD CONSTRAINT "patients_assigned_to_user_id_users_id_fk" FOREIGN KEY ("assigned_to_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exercises" ADD CONSTRAINT "exercises_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_sessions" ADD CONSTRAINT "test_sessions_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_sessions" ADD CONSTRAINT "test_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_sessions" ADD CONSTRAINT "test_sessions_patient_id_patients_id_fk" FOREIGN KEY ("patient_id") REFERENCES "public"."patients"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_sessions" ADD CONSTRAINT "test_sessions_exercise_id_exercises_id_fk" FOREIGN KEY ("exercise_id") REFERENCES "public"."exercises"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "test_entries" ADD CONSTRAINT "test_entries_test_session_id_test_sessions_id_fk" FOREIGN KEY ("test_session_id") REFERENCES "public"."test_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "calculation_results" ADD CONSTRAINT "calculation_results_test_session_id_test_sessions_id_fk" FOREIGN KEY ("test_session_id") REFERENCES "public"."test_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "training_zones" ADD CONSTRAINT "training_zones_calculation_result_id_calculation_results_id_fk" FOREIGN KEY ("calculation_result_id") REFERENCES "public"."calculation_results"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "target_loads" ADD CONSTRAINT "target_loads_calculation_result_id_calculation_results_id_fk" FOREIGN KEY ("calculation_result_id") REFERENCES "public"."calculation_results"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_tenant_id_tenants_id_fk" FOREIGN KEY ("tenant_id") REFERENCES "public"."tenants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "patients_tenant_email_unique" ON "patients" USING btree ("tenant_id","email") WHERE "patients"."email" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "patients_tenant_name_idx" ON "patients" USING btree ("tenant_id","last_name","first_name");--> statement-breakpoint
CREATE UNIQUE INDEX "exercises_global_name_unique" ON "exercises" USING btree ("name") WHERE "exercises"."is_global" = true;--> statement-breakpoint
CREATE INDEX "test_sessions_patient_exercise_idx" ON "test_sessions" USING btree ("tenant_id","patient_id","exercise_id","session_date");