import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  generateActivationCode,
  hashActivationCode,
  signLicense,
  type LicensePayload,
} from "@/lib/licensing/license";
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
  if (parsed.data.reissue && existing.status === "REVOKED" && !parsed.data.restore) {
    return NextResponse.json(
      { error: "Revoked licenses cannot be reissued." },
      { status: 400 }
    );
  }
  if (parsed.data.restore && existing.status !== "REVOKED") {
    return NextResponse.json(
      { error: "Only revoked licenses can be restored." },
      { status: 400 }
    );
  }

  const startsAt = parsed.data.startsAt ?? existing.startsAt;
  const expiresAt = parsed.data.expiresAt ?? existing.expiresAt;
  const shopName = parsed.data.shopName ?? existing.shopName;
  const plan = parsed.data.plan ?? existing.plan;
  const pricing = parsed.data.plan
    ? await prisma.licensePlanPricing.findUnique({ where: { plan: parsed.data.plan } })
    : null;
  if (parsed.data.plan && !pricing) {
    return NextResponse.json({ error: "The selected plan has no configured price." }, { status: 400 });
  }
  const planPrice = pricing?.price ?? existing.planPrice;
  const currency = pricing?.currency ?? existing.currency;
  const shouldReissue = parsed.data.reissue || parsed.data.restore;
  const activationCode = shouldReissue ? generateActivationCode() : undefined;
  const locationAddress = parsed.data.locationAddress ?? existing.locationAddress ?? undefined;
  const latitude = parsed.data.latitude ?? existing.latitude ?? undefined;
  const longitude = parsed.data.longitude ?? existing.longitude ?? undefined;
  const payload: LicensePayload = {
    licenseNumber: existing.licenseNumber,
    shopName,
    plan,
    planPrice: Number(planPrice),
    currency,
    installationId: shouldReissue ? "" : existing.installationId ?? "",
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
      status: parsed.data.restore ? "ACTIVE" : parsed.data.status ?? existing.status,
      installationId: shouldReissue ? null : existing.installationId,
      shopName,
      plan,
      planPrice,
      currency,
      ...(activationCode
        ? {
            activationCodeHash: hashActivationCode(activationCode),
            activationCode,
          }
        : {}),
      startsAt,
      expiresAt,
      locationAddress,
      latitude,
      longitude,
      payload,
      signature: licenseFile.signature,
      events: {
        create: {
          type: parsed.data.restore
            ? "RESTORED"
            : parsed.data.reissue
              ? "REISSUED"
              : eventType,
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
      activationCode,
      licenseFile: activationCode ? { ...licenseFile, activationCode } : licenseFile,
    },
  });
}
