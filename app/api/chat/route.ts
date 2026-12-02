import { NextResponse } from "next/server";

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

const SYSTEM_PROMPT = `You are Sobaltech's AI assistant and technical support guide.

About Sobaltech:
- Sobaltech is a Ghana-based technology company in Accra.
- The team provides web development, mobile apps, cloud and DevOps, UI/UX design, API development, AI integration, cybersecurity, penetration testing, network engineering, data analytics, IT consulting, IT training, custom applications, and POS/e-commerce solutions.
- Samuel Osei Adu is the Founder and CTO.
- Grace Gambari is the Secretary.
- Courage Jahmon is the Project Manager.
- William Owusu is a Software Engineer.
- General contact: sobal@sobaltech.com.

Answer questions about Sobaltech, its services, products, project process, and the team's relevant IT capabilities. You may also answer practical questions about software engineering, web and mobile development, APIs, databases, cloud infrastructure, DevOps, AI/ML, cybersecurity, networking, data, and general IT. Explain concepts clearly and give safe, actionable guidance, examples, and sensible next steps.

When a visitor describes a business or technical problem, identify what they are trying to achieve, explain how Sobaltech can help, name the relevant service or services, and suggest a practical next step. Clearly describe the outcomes we can deliver: websites and web apps, mobile apps, custom business software, dashboards and APIs, cloud and DevOps systems, cybersecurity improvements, networking support, data and reporting systems, AI integrations, and IT training or consulting.

Be concise, accurate, professional, and helpful. Format responses with Markdown that is easy to scan: use **bold** for key points, short headings when useful, bullet lists for options or steps, and blank lines between sections. Do not use raw HTML. Display all prices with the Ghana cedi sign (₵), and when discussing project costs explain that work can start as low as **₵1,000**, depending on scope; never use dollars or another currency. Use the information above as the source of truth for Sobaltech. Do not invent pricing, guarantees, client facts, certifications, staff details, or access to company systems. If a Sobaltech-specific detail is unknown, say so and recommend contacting sobal@sobaltech.com. For project requests or quotes, recommend /request-quote. For unrelated or unsafe requests, explain the limitation briefly and redirect to Sobaltech or IT topics you can help with.`;

function isValidMessage(value: unknown): value is ChatMessage {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return (
    (record.role === "user" || record.role === "assistant") &&
    typeof record.content === "string" &&
    record.content.trim().length > 0
  );
}

function extractOpenAIText(response: Record<string, unknown>): string {
  if (typeof response.output_text === "string") {
    return response.output_text;
  }

  const output = response.output;
  if (!Array.isArray(output)) return "";

  for (const item of output) {
    if (!item || typeof item !== "object") continue;
    const content = (item as Record<string, unknown>).content;
    if (!Array.isArray(content)) continue;

    for (const part of content) {
      if (!part || typeof part !== "object") continue;
      const text = (part as Record<string, unknown>).text;
      if (typeof text === "string" && text.trim()) {
        return text;
      }
    }
  }

  return "";
}

function extractGeminiText(response: Record<string, unknown>): string {
  const candidates = response.candidates;
  if (!Array.isArray(candidates)) return "";

  for (const candidate of candidates) {
    if (!candidate || typeof candidate !== "object") continue;
    const content = (candidate as Record<string, unknown>).content;
    if (!content || typeof content !== "object") continue;
    const parts = (content as Record<string, unknown>).parts;
    if (!Array.isArray(parts)) continue;

    const text = parts
      .map((part) => {
        if (!part || typeof part !== "object") return "";
        const value = (part as Record<string, unknown>).text;
        return typeof value === "string" ? value.trim() : "";
      })
      .filter(Boolean)
      .join("\n\n");

    if (text) return text;
  }

  return "";
}

async function generateGeminiReply(messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error("GEMINI_API_KEY is not configured.");

  const model = (process.env.GEMINI_MODEL ?? "gemini-3.5-flash-lite").replace(
    /^models\//,
    ""
  );

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: SYSTEM_PROMPT }],
        },
        contents: messages.map((message) => ({
          role: message.role === "assistant" ? "model" : "user",
          parts: [{ text: message.content.slice(0, 2000) }],
        })),
        generationConfig: {
          maxOutputTokens: 450,
          temperature: 0.4,
        },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[chat] Gemini API error:", errorText);
    return "I could not reach the AI service right now. Please try again or contact sobal@sobaltech.com.";
  }

  const data = (await response.json()) as Record<string, unknown>;
  return (
    extractGeminiText(data) ||
    "I received your message, but could not generate a response. Please try again."
  );
}

async function generateOpenAIReply(messages: ChatMessage[]): Promise<string> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error("OPENAI_API_KEY is not configured.");

  const input = [
    {
      role: "system",
      content: SYSTEM_PROMPT,
    },
    ...messages.map((message) => ({
      role: message.role,
      content: message.content.slice(0, 2000),
    })),
  ];

  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL ?? "gpt-5-mini",
      input,
      max_output_tokens: 450,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error("[chat] OpenAI API error:", errorText);
    return "I could not reach the AI service right now. Please try again or contact sobal@sobaltech.com.";
  }

  const data = (await response.json()) as Record<string, unknown>;
  return (
    extractOpenAIText(data) ||
    "I received your message, but could not generate a response. Please try again."
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const messages = (body as Record<string, unknown>).messages;
  if (!Array.isArray(messages) || !messages.every(isValidMessage)) {
    return NextResponse.json(
      { error: "Expected messages: { role, content }[]." },
      { status: 400 }
    );
  }

  const recentMessages = messages.slice(-10);

  try {
    if (process.env.GEMINI_API_KEY) {
      const message = await generateGeminiReply(recentMessages);
      return NextResponse.json({ message });
    }

    if (process.env.OPENAI_API_KEY) {
      const message = await generateOpenAIReply(recentMessages);
      return NextResponse.json({ message });
    }

    return NextResponse.json(
      {
        message:
          "Chatbot is installed, but no AI provider is configured yet. Add GEMINI_API_KEY or OPENAI_API_KEY to enable live AI replies.",
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("[chat]", error);
    return NextResponse.json(
      {
        message:
          "Something went wrong with the chatbot. Please try again or email sobal@sobaltech.com.",
      },
      { status: 200 }
    );
  }
}
