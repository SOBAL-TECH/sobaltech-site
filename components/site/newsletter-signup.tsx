"use client";

import { useState } from "react";
import { Loader2, ArrowRight, CheckCircle2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function NewsletterSignup({ className }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!email.trim() || status === "loading") return;

    setStatus("loading");

    try {
      const response = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (!response.ok) throw new Error("Subscription failed");
      setStatus("success");
      setEmail("");
    } catch {
      setStatus("error");
    }
  };

  if (status === "success") {
    return (
      <div
        className={cn(
          "flex items-center gap-2 py-2 text-sm text-brand-300",
          className,
        )}
      >
        <CheckCircle2 className="h-4 w-4 shrink-0" />
        <span>You&apos;re in! Check your inbox for a confirmation.</span>
      </div>
    );
  }

  return (
    <div className={className}>
      <form onSubmit={handleSubmit} className="flex gap-2">
        <Input
          type="email"
          placeholder="your@email.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          aria-label="Email address"
          className="h-9 min-w-0 flex-1 border-white/10 bg-white/[0.05] text-sm text-white placeholder:text-white/25 focus-visible:border-brand-500/50 focus-visible:ring-brand-500/20"
        />
        <Button
          type="submit"
          size="sm"
          disabled={status === "loading"}
          aria-label="Subscribe"
          className="h-9 shrink-0 bg-brand-500 px-3 text-white hover:bg-brand-600"
        >
          {status === "loading" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
        </Button>
      </form>
      {status === "error" && (
        <p className="mt-2 text-xs text-rose-300">
          We could not save your subscription. Please email sobal@sobaltech.com.
        </p>
      )}
    </div>
  );
}
