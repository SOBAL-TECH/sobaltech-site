import { z } from "zod";

const dateValue = z.coerce.date();

export const CreateLicenseSchema = z
  .object({
    shopName: z.string().trim().min(1).max(200),
    plan: z.enum(["REGULAR", "PREMIUM", "ENTERPRISE", "CUSTOM"]),
    startsAt: dateValue,
    expiresAt: dateValue,
    locationAddress: z.string().trim().max(500).optional(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    features: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  })
  .refine((value) => value.expiresAt > value.startsAt, {
    message: "expiresAt must be after startsAt.",
    path: ["expiresAt"],
  });

export const UpdatePlanPricingSchema = z.object({
  price: z.coerce.number().min(0).max(999999999),
  currency: z.string().trim().regex(/^[A-Z]{3}$/),
});

export const ActivateLicenseSchema = z.object({
  licenseNumber: z.string().trim().min(1).max(100),
  activationCode: z.string().trim().min(8).max(100),
  installationId: z.string().trim().min(8).max(200),
});

export const UpdateLicenseSchema = z
  .object({
    reissue: z.boolean().optional(),
    restore: z.boolean().optional(),
    shopName: z.string().trim().min(1).max(200).optional(),
    plan: z.enum(["REGULAR", "PREMIUM", "ENTERPRISE", "CUSTOM"]).optional(),
    status: z.enum(["ACTIVE", "SUSPENDED", "REVOKED"]).optional(),
    startsAt: dateValue.optional(),
    expiresAt: dateValue.optional(),
    locationAddress: z.string().trim().max(500).optional(),
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),
  })
  .refine(
    (value) =>
      !value.startsAt ||
      !value.expiresAt ||
      value.expiresAt > value.startsAt,
    {
      message: "expiresAt must be after startsAt.",
      path: ["expiresAt"],
    }
  );
