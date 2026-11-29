import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { signLicense, type LicensePayload } from "@/lib/licensing/license";
import { UpdateLicenseSchema } from "@/lib/validations/licensing";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return null;
  }

  return session.user;
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await requireSuperAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const { id } = await context.params;
  const body = await request.json().catch(() => null);
  const parsed = UpdateLicenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid license update.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const existing = await prisma.license.findUnique({ where: { id } });
  if (!existing) {
    return NextResponse.json({ error: "License not found." }, { status: 404 });
  }

  const startsAt = parsed.data.startsAt ?? existing.startsAt;
  const expiresAt = parsed.data.expiresAt ?? existing.expiresAt;
  const locationAddress = parsed.data.locationAddress ?? existing.locationAddress ?? undefined;
  const latitude = parsed.data.latitude ?? existing.latitude ?? undefined;
  const longitude = parsed.data.longitude ?? existing.longitude ?? undefined;
  const payload: LicensePayload = {
    licenseNumber: existing.licenseNumber,
    shopName: existing.shopName,
    plan: existing.plan,
    planPrice: Number(existing.planPrice),
    currency: existing.currency,
    installationId: existing.installationId ?? "",
    startsAt: startsAt.toISOString(),
    expiresAt: expiresAt.toISOString(),
    locationAddress,
    latitude,
    longitude,
    features: existing.features,
  };
  const licenseFile = signLicense(payload);
  const eventType =
    parsed.data.status === "REVOKED"
      ? "REVOKED"
      : parsed.data.expiresAt
        ? "RENEWED"
        : "CHECKED";

  const license = await prisma.license.update({
    where: { id },
    data: {
      status: parsed.data.status ?? existing.status,
      startsAt,
      expiresAt,
      locationAddress,
      latitude,
      longitude,
      payload,
      signature: licenseFile.signature,
      events: {
        create: {
          type: eventType,
          metadata: { updatedById: user.id },
        },
      },
    },
  });

  return NextResponse.json({
    data: {
      id: license.id,
      licenseNumber: license.licenseNumber,
      status: license.status,
      licenseFile,
    },
  });
}
