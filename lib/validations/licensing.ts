import { z } from "zod";

const dateValue = z.coerce.date();

export const CreateLicenseSchema = z
  .object({
    shopName: z.string().trim().min(1).max(200),
    installationId: z.string().trim().min(8).max(200),
    startsAt: dateValue,
    expiresAt: dateValue,
    features: z.array(z.string().trim().min(1).max(80)).max(50).default([]),
  })
  .refine((value) => value.expiresAt > value.startsAt, {
    message: "expiresAt must be after startsAt.",
    path: ["expiresAt"],
  });

export const ActivateLicenseSchema = z.object({
  licenseNumber: z.string().trim().min(1).max(100),
  activationCode: z.string().trim().min(8).max(100),
  installationId: z.string().trim().min(8).max(200),
});

export const UpdateLicenseSchema = z
  .object({
    status: z.enum(["ACTIVE", "SUSPENDED", "REVOKED"]).optional(),
    startsAt: dateValue.optional(),
    expiresAt: dateValue.optional(),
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
