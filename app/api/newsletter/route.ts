import { NextResponse } from "next/server";
import { z } from "zod";
import { sendNewsletterSubscriptionNotification } from "@/lib/email";

const newsletterSchema = z.object({
  email: z.string().email().max(254),
});

export async function POST(request: Request) {
  try {
    const body = newsletterSchema.parse(await request.json());
    await sendNewsletterSubscriptionNotification(body.email);
    return NextResponse.json({ success: true });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
    }
    console.error("Newsletter subscription failed:", error);
    return NextResponse.json(
      { error: "Newsletter subscription is temporarily unavailable." },
      { status: 503 },
    );
  }
}
