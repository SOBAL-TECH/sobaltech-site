import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";
import { prisma } from "@/lib/db";

const IMAP_HOST = process.env.IMAP_HOST ?? "imap.zoho.com";
const IMAP_PORT = Number(process.env.IMAP_PORT ?? 993);
const IMAP_USER = process.env.IMAP_USER ?? process.env.SMTP_USER;
const IMAP_PASS = process.env.IMAP_PASS ?? process.env.SMTP_PASS;

export async function syncZohoInbox() {
  if (!IMAP_USER || !IMAP_PASS) {
    throw new Error("Zoho IMAP is not configured. Set IMAP_USER and IMAP_PASS.");
  }

  const client = new ImapFlow({
    host: IMAP_HOST,
    port: IMAP_PORT,
    secure: true,
    auth: { user: IMAP_USER, pass: IMAP_PASS },
    logger: false,
  });

  let synced = 0;
  try {
    await client.connect();
    const lock = await client.getMailboxLock("INBOX");
    try {
      const mailbox = client.mailbox;
      const uidNext =
        mailbox && typeof mailbox === "object" && "uidNext" in mailbox
          ? Number(mailbox.uidNext)
          : 1;
      const firstUid = Math.max(1, uidNext - 50);
      for await (const message of client.fetch(
        `${firstUid}:*`,
        { uid: true, envelope: true, source: true, internalDate: true },
        { uid: true },
      )) {
        if (!message.source) continue;

        const parsed = await simpleParser(message.source);
        const from = parsed.from?.value[0];
        const to = parsed.to
          ? (Array.isArray(parsed.to) ? parsed.to : [parsed.to]).flatMap((address) =>
          address.value
            .map((entry) => entry.address)
            .filter((address): address is string => Boolean(address)),
            )
          : [];
        const messageId =
          parsed.messageId ??
          message.envelope?.messageId ??
          `zoho-${message.uid}-${String(message.internalDate ?? "")}`;
        const receivedAt = parsed.date
          ? new Date(parsed.date)
          : new Date(message.internalDate ?? Date.now());

        await prisma.receivedEmail.upsert({
          where: { messageId },
          update: {
            fromName: from?.name ?? null,
            fromEmail: from?.address ?? "unknown",
            to,
            subject: parsed.subject ?? "(No subject)",
            text: parsed.text ?? "",
            html: typeof parsed.html === "string" ? parsed.html : null,
            receivedAt,
          },
          create: {
            messageId,
            fromName: from?.name ?? null,
            fromEmail: from?.address ?? "unknown",
            to,
            subject: parsed.subject ?? "(No subject)",
            text: parsed.text ?? "",
            html: typeof parsed.html === "string" ? parsed.html : null,
            receivedAt,
          },
        });
        synced += 1;
      }
    } finally {
      lock.release();
    }
  } finally {
    if (client.usable) {
      await client.logout().catch(() => undefined);
    }
  }

  return { synced };
}
