/**
 * Seed script: creates the first admin account and a starter service catalog.
 *
 *   npm run seed -w server
 *
 * Safe to run more than once (see the notes next to each step).
 */
import { z } from "zod";
import { connectDB, disconnectDB } from "../config/db";
import { isProduction } from "../config/env"; // also loads server/.env
import { Service, User, type IService } from "../models";
import { registerSchema } from "../modules/auth/auth.schema";

/* ────────────────────────────────────────────────────────────
 * 1. Seed settings (read from server/.env)
 * ──────────────────────────────────────────────────────────── */

// Reuse the sign-up rules so the admin email and password are held to the same standard.
const seedEnvSchema = z.object({
  SEED_ADMIN_EMAIL: registerSchema.shape.email,
  SEED_ADMIN_PASSWORD: registerSchema.shape.password,
  SEED_ADMIN_FIRST_NAME: z.string().trim().min(1).default("Afya"),
  SEED_ADMIN_LAST_NAME: z.string().trim().min(1).default("Admin"),
});

type SeedConfig = z.infer<typeof seedEnvSchema>;

function readSeedConfig(): SeedConfig {
  const parsed = seedEnvSchema.safeParse(process.env);

  if (!parsed.success) {
    const problems = parsed.error.issues
      .map(
        (issue) => `  - ${issue.path.map(String).join(".")}: ${issue.message}`,
      )
      .join("\n");
    console.error(`\nInvalid seed settings in server/.env:\n${problems}\n`);
    console.error(
      "Add SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD (see .env.example).\n",
    );
    process.exit(1);
  }

  return parsed.data;
}

/* ────────────────────────────────────────────────────────────
 * 2. Starter catalog
 * ──────────────────────────────────────────────────────────── */

// `price` is in normal units (e.g. 25 = 25.00). It is converted to minor units when saved.
type SeedService = Pick<
  IService,
  | "name"
  | "slug"
  | "category"
  | "description"
  | "pricingModel"
  | "defaultDurationMinutes"
  | "allowedProfessions"
  | "requiresPrescription"
> & { price: number };

const legacySlugs = [
  "wound-dressing-care",
  "injection-administration",
  "iv-infusion-therapy",
  "vital-signs-health-check",
  "post-surgical-nursing-care",
  "physiotherapy-session",
  "stroke-rehabilitation-session",
  "back-joint-pain-therapy",
  "general-practitioner-home-visit",
  "chronic-condition-follow-up-visit",
  "elderly-companion-daily-living-support",
  "overnight-elderly-care",
];

const CATALOG: SeedService[] = [
  {
    name: "Home Nursing", slug: "home-nursing",
    category: "nursing", description: "Nursing visits for wound care and routine monitoring.",
    pricingModel: "fixed", price: 800, defaultDurationMinutes: 60,
    allowedProfessions: ["nurse"], requiresPrescription: false,
  },
  {
    name: "Doctor Home Visit", slug: "doctor-home-visit",
    category: "other", description: "A home consultation with a doctor for non-urgent concerns.",
    pricingModel: "fixed", price: 1500, defaultDurationMinutes: 60,
    allowedProfessions: ["doctor"], requiresPrescription: false,
  },
  {
    name: "Caregiver Support", slug: "caregiver-support",
    category: "elderly_care", description: "Help with daily activities and companionship at home.",
    pricingModel: "fixed", price: 700, defaultDurationMinutes: 120,
    allowedProfessions: ["caregiver","nurse"], requiresPrescription: false,
  },
  {
    name: "Chronic/Recovery Follow-up", slug: "chronic-recovery-follow-up",
    category: "chronic_care", description: "Follow-up visits for chronic conditions or recovery after treatment.",
    pricingModel: "fixed", price: 1000, defaultDurationMinutes: 60,
    allowedProfessions: ["doctor","nurse"], requiresPrescription: false,
  },
];

/* ────────────────────────────────────────────────────────────
 * 3. Seeding steps
 * ──────────────────────────────────────────────────────────── */

async function seedAdmin(config: SeedConfig): Promise<void> {
  const email = config.SEED_ADMIN_EMAIL;

  const existing = await User.findOne({ email }).select("role");

  if (existing) {
    // Never overwrite an existing account's password or role.
    console.log(
      existing.role === "admin"
        ? `Admin: ${email} already exists, skipped.`
        : `Admin: WARNING ${email} exists but its role is "${existing.role}". Left unchanged.`,
    );
    return;
  }

  const admin = new User({
    email,
    firstName: config.SEED_ADMIN_FIRST_NAME,
    lastName: config.SEED_ADMIN_LAST_NAME,
    role: "admin",
    isEmailVerified: true,
  });
  await admin.setPassword(config.SEED_ADMIN_PASSWORD);
  await admin.save();

  console.log(`Admin: created ${email}`);
}

async function seedServices(): Promise<void> {
  const currency = "ETB";
  let created = 0;
  let updated = 0;

  for (const { price, ...service } of CATALOG) {
    const result = await Service.updateOne(
      { slug: service.slug },
      {
        // Always bring the catalog entry up to date with this file...
        $set: {
          ...service,
          // Math.round avoids floating-point surprises (19.99 * 100 = 1998.9999...).
          basePrice: { amount: Math.round(price * 100), currency },
        },
        // ...but only turn it on when first created, so a service an admin deactivated stays off.
        $setOnInsert: { isActive: true },
      },
      { upsert: true, runValidators: true },
    );

    if (result.upsertedCount > 0) created++;
    else updated++;
  }

  // Retire only the former starter services, preserving historical references.
  await Service.updateMany({ slug: { $in: legacySlugs } }, { $set: { isActive: false } });
  console.log(
    `Services: ${created} created, ${updated} updated (${CATALOG.length} in catalog, currency ${currency}).`,
  );
}

/* ────────────────────────────────────────────────────────────
 * 4. Run
 * ──────────────────────────────────────────────────────────── */

async function main(): Promise<void> {
  if (isProduction && !process.argv.includes("--allow-production")) {
    console.error(
      "Refusing to seed while NODE_ENV=production. Re-run with --allow-production if you really mean it.",
    );
    process.exit(1);
  }

  const config = readSeedConfig();

  await connectDB();

  // Make sure unique indexes exist before writing, so duplicates are rejected properly.
  await Promise.all([User.init(), Service.init()]);

  await seedAdmin(config);
  await seedServices();

  console.log("Seed finished.");
}

main()
  .catch((error) => {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
