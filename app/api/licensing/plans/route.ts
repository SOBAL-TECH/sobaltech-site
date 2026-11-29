import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { UpdatePlanPricingSchema } from "@/lib/validations/licensing";

export const runtime = "nodejs";

const DEFAULTS = {
  REGULAR: 0,
  PREMIUM: 0,
  ENTERPRISE: 0,
  CUSTOM: 0,
} as const;

async function requireSuperAdmin() {
  const session = await auth();
  return session?.user?.role === "SUPER_ADMIN";
}

async function ensurePlans() {
  await Promise.all(
    Object.entries(DEFAULTS).map(([plan, price]) =>
      prisma.licensePlanPricing.upsert({
        where: { plan: plan as keyof typeof DEFAULTS },
        update: {},
        create: { plan: plan as keyof typeof DEFAULTS, price, currency: "GHS" },
      })
    )
  );
}

export async function GET() {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  await ensurePlans();
  const plans = await prisma.licensePlanPricing.findMany({ orderBy: { plan: "asc" } });
  return NextResponse.json({
    data: plans.map((plan) => ({ ...plan, price: Number(plan.price) })),
  });
}

export async function PATCH(request: Request) {
  if (!(await requireSuperAdmin())) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const body = await request.json().catch(() => null);
  const plan = typeof body?.plan === "string" ? body.plan : "";
  if (!["REGULAR", "PREMIUM", "ENTERPRISE", "CUSTOM"].includes(plan)) {
    return NextResponse.json({ error: "Invalid plan." }, { status: 400 });
  }
  const parsed = UpdatePlanPricingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid plan pricing." }, { status: 400 });
  }
  const pricing = await prisma.licensePlanPricing.upsert({
    where: { plan: plan as "REGULAR" | "PREMIUM" | "ENTERPRISE" | "CUSTOM" },
    update: parsed.data,
    create: { plan: plan as "REGULAR" | "PREMIUM" | "ENTERPRISE" | "CUSTOM", ...parsed.data },
  });
  return NextResponse.json({
    data: { ...pricing, price: Number(pricing.price) },
  });
}
