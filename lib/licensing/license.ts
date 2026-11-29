import {
  createHash,
  createPrivateKey,
  randomBytes,
  sign,
} from "node:crypto";

export type LicensePayload = {
  licenseNumber: string;
  shopName: string;
  plan: "REGULAR" | "PREMIUM" | "ENTERPRISE" | "CUSTOM";
  planPrice?: number;
  currency?: string;
  installationId: string;
  startsAt: string;
  expiresAt: string;
  locationAddress?: string;
  latitude?: number;
  longitude?: number;
  features: string[];
};

export type LicenseFile = {
  payload: LicensePayload;
  signature: string;
  activationCode?: string;
};

function canonicalize(payload: LicensePayload): string {
  return JSON.stringify({
    licenseNumber: payload.licenseNumber,
    shopName: payload.shopName,
    plan: payload.plan,
    planPrice: payload.planPrice ?? null,
    currency: payload.currency ?? null,
    installationId: payload.installationId,
    startsAt: payload.startsAt,
    expiresAt: payload.expiresAt,
    locationAddress: payload.locationAddress ?? null,
    latitude: payload.latitude ?? null,
    longitude: payload.longitude ?? null,
    features: payload.features,
  });
}

function getPrivateKey() {
  const value = process.env.LICENSE_PRIVATE_KEY?.replace(/\\n/g, "\n");
  if (!value) {
    throw new Error("LICENSE_PRIVATE_KEY is not configured.");
  }

  return createPrivateKey(value);
}

export function signLicense(payload: LicensePayload): LicenseFile {
  return {
    payload,
    signature: sign(null, Buffer.from(canonicalize(payload)), getPrivateKey()).toString(
      "base64"
    ),
  };
}

export function hashActivationCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export function generateLicenseNumber(): string {
  return `LIC-${new Date().toISOString().slice(0, 10).replaceAll("-", "")}-${randomBytes(4)
    .toString("hex")
    .toUpperCase()}`;
}

export function generateActivationCode(): string {
  return randomBytes(12).toString("hex").toUpperCase();
}

export function canonicalLicensePayload(payload: LicensePayload): string {
  return canonicalize(payload);
}
