import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  generateActivationCode,
  generateLicenseNumber,
  hashActivationCode,
  signLicense,
  type LicensePayload,
} from "@/lib/licensing/license";
import { CreateLicenseSchema } from "@/lib/validations/licensing";

export const runtime = "nodejs";

async function requireSuperAdmin() {
  const session = await auth();
  if (!session?.user || session.user.role !== "SUPER_ADMIN") {
    return null;
  }

  return session.user;
}

export async function GET() {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const licenses = await prisma.license.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      licenseNumber: true,
      shopName: true,
      plan: true,
      planPrice: true,
      currency: true,
      installationId: true,
      activationCode: true,
      startsAt: true,
      expiresAt: true,
      locationAddress: true,
      latitude: true,
      longitude: true,
      features: true,
      status: true,
      createdAt: true,
      updatedAt: true,
      payload: true,
      signature: true,
    },
  });

  return NextResponse.json({
    data: licenses.map((license) => ({
      ...license,
      planPrice: Number(license.planPrice),
      licenseFile: {
        payload: license.payload,
        signature: license.signature,
        activationCode: license.activationCode ?? undefined,
      },
    })),
  });
}

export async function POST(request: Request) {
  const user = await requireSuperAdmin();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreateLicenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid license data.", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const licenseNumber = generateLicenseNumber();
  const activationCode = generateActivationCode();
  const pricing = await prisma.licensePlanPricing.findUnique({
    where: { plan: parsed.data.plan },
  });
  if (!pricing) {
    return NextResponse.json(
      { error: "Configure the selected plan price before creating a license." },
      { status: 400 }
    );
  }
  const payload: LicensePayload = {
    licenseNumber,
    shopName: parsed.data.shopName,
    plan: parsed.data.plan,
    planPrice: Number(pricing.price),
    currency: pricing.currency,
    installationId: "",
    startsAt: parsed.data.startsAt.toISOString(),
    expiresAt: parsed.data.expiresAt.toISOString(),
    locationAddress: parsed.data.locationAddress,
    latitude: parsed.data.latitude,
    longitude: parsed.data.longitude,
    features: parsed.data.features,
  };
  const licenseFile = signLicense(payload);

  const license = await prisma.license.create({
    data: {
      licenseNumber,
      shopName: payload.shopName,
      plan: payload.plan,
      planPrice: pricing.price,
      currency: pricing.currency,
      installationId: null,
      activationCodeHash: hashActivationCode(activationCode),
      activationCode,
      startsAt: parsed.data.startsAt,
      expiresAt: parsed.data.expiresAt,
      locationAddress: parsed.data.locationAddress,
      latitude: parsed.data.latitude,
      longitude: parsed.data.longitude,
      features: payload.features,
      payload,
      signature: licenseFile.signature,
      createdById: user.id,
      events: {
        create: {
          type: "CREATED",
          metadata: { createdById: user.id },
        },
      },
    },
  });

  return NextResponse.json(
    {
      data: {
        id: license.id,
        licenseNumber,
        activationCode,
        licenseFile: { ...licenseFile, activationCode },
      },
    },
    { status: 201 }
  );
}
