import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { prisma } from "@/lib/db";
import { hashActivationCode } from "@/lib/licensing/license";
import { ActivateLicenseSchema } from "@/lib/validations/licensing";

export const runtime = "nodejs";

function hashesMatch(left: string, right: string): boolean {
  const leftBuffer = Buffer.from(left, "utf8");
  const rightBuffer = Buffer.from(right, "utf8");
  return (
    leftBuffer.length === rightBuffer.length &&
    timingSafeEqual(leftBuffer, rightBuffer)
  );
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = ActivateLicenseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid activation request." }, { status: 400 });
  }

  const license = await prisma.license.findUnique({
    where: { licenseNumber: parsed.data.licenseNumber },
  });

  if (
    !license ||
    !hashesMatch(license.activationCodeHash, hashActivationCode(parsed.data.activationCode)) ||
    license.installationId !== parsed.data.installationId ||
    license.status !== "ACTIVE"
  ) {
    return NextResponse.json({ error: "Activation failed." }, { status: 403 });
  }

  const now = new Date();
  if (now < license.startsAt || now >= license.expiresAt) {
    return NextResponse.json({ error: "License is not currently active." }, { status: 403 });
  }

  await prisma.licenseEvent.create({
    data: {
      licenseId: license.id,
      type: "ACTIVATED",
      metadata: { installationId: parsed.data.installationId },
    },
  });

  return NextResponse.json({
    data: {
      licenseFile: {
        payload: license.payload,
        signature: license.signature,
      },
    },
  });
}
