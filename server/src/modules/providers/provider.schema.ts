import { z } from "zod";
import { PROFESSIONS } from "../../models";

export const serviceCity = z.enum(["Kombolcha", "Dessie"]);

/* ────────────────────────────────────────────────────────────
 * 1. Reusable field rules
 * ──────────────────────────────────────────────────────────── */

const documentLink = z.string().trim().max(2048).regex(/^https:\/\//i).pipe(z.url({ protocol: /^https$/ }))
  .refine(value => URL.canParse(value) && !new URL(value).username && !new URL(value).password, "Use a link without credentials");

export function currentDocuments() {
  return {
    "license.expiresAt": { $gt: new Date() },
    "license.documentUrl": /^https:\/\//i,
    identityDocumentUrl: /^https:\/\//i,
  };
}

// A MongoDB id: 24 hex characters. Lowercased so it matches the ids stored in the database.
export const objectIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-f0-9]{24}$/, "Must be a valid id");
const qualificationSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(120),
  institution: z.string().trim().min(1).max(120).optional(),
  year: z
    .number()
    .int()
    .min(1950)
    .refine(
      (year) => year <= new Date().getFullYear(),
      "Year cannot be in the future",
    )
    .optional(),
});

/* ────────────────────────────────────────────────────────────
 * 2. Create my provider profile
 *    (verification, rating counters and the owner are NOT accepted from the client)
 * ──────────────────────────────────────────────────────────── */

export const createProviderProfileSchema = z.object({
  profession: z.enum(PROFESSIONS),
  headline: z.string().trim().min(1).max(120).optional(),
  bio: z.string().trim().min(1).max(1500).optional(),
  yearsOfExperience: z.number().int().min(0).max(60).optional(),

  specialties: z
    .array(z.string().trim().toLowerCase().min(1).max(50))
    .max(15)
    .default([]),
  languages: z
    .array(
      z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z]{2}$/, "Use 2-letter language codes, e.g. en"),
    )
    .max(10)
    .default([]),
  qualifications: z.array(qualificationSchema).max(10).default([]),

  license: z.object({
    number: z.string().trim().min(1, "License number is required").max(60),
    issuingBody: z.string().trim().min(1, "Issuing body is required").max(120),
    expiresAt: z.iso.datetime({ offset: true }).transform(value => new Date(value))
      .refine(date => date > new Date(), "License has already expired"),
    documentUrl: documentLink,
  }),
  identityDocumentUrl: documentLink,

  // Catalog services this provider wants to offer. Duplicates are removed.
  serviceIds: z
    .array(objectIdSchema)
    .max(30)
    .default([])
    .transform((ids) => [...new Set(ids)]),

  serviceArea: z.object({
    // Clients send plain latitude/longitude; the service converts them to GeoJSON.
    location: z.object({
      latitude: z.number().min(-90).max(90),
      longitude: z.number().min(-180).max(180),
    }),
    radiusKm: z.number().min(1).max(200).default(10),
    city: serviceCity,
    region: z.string().trim().min(1).max(100).optional(),
  }),
});

/* ────────────────────────────────────────────────────────────
 * 3. TypeScript type derived from the schema
 * ──────────────────────────────────────────────────────────── */

export type CreateProviderProfileInput = z.infer<
  typeof createProviderProfileSchema
>;
