import { NextResponse } from "next/server";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";
import { formatQuantity } from "@/lib/constants";

export const dynamic = "force-dynamic";
export const revalidate = 0;

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r\n|\r|\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const maxBytes = 75;
  if (encoder.encode(line).length <= maxBytes) return line;

  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;

  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const limit = parts.length === 0 ? maxBytes : maxBytes - 1; // account for leading space
    if (currentBytes + chBytes > limit && current.length > 0) {
      parts.push(current);
      current = ch;
      currentBytes = chBytes;
    } else {
      current += ch;
      currentBytes += chBytes;
    }
  }
  if (current.length > 0) parts.push(current);

  return parts.join("\r\n ");
}

function formatDateCompact(isoDate: string): string {
  return isoDate.slice(0, 10).replace(/-/g, "");
}

function addDaysCompact(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.slice(0, 10).split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, (d ?? 1) + days));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(dt.getUTCDate()).padStart(2, "0");
  return `${yy}${mm}${dd}`;
}

function formatUtcTimestamp(date: Date): string {
  const yy = date.getUTCFullYear();
  const mm = String(date.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(date.getUTCDate()).padStart(2, "0");
  const hh = String(date.getUTCHours()).padStart(2, "0");
  const min = String(date.getUTCMinutes()).padStart(2, "0");
  const ss = String(date.getUTCSeconds()).padStart(2, "0");
  return `${yy}${mm}${dd}T${hh}${min}${ss}Z`;
}

function buildCalendar(eventBlocks: string[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Crumb Homebaker//Order Calendar//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:Crumb Bake Orders",
    "X-WR-CALDESC:Pending and baking customer orders from Crumb.",
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H",
    "X-PUBLISHED-TTL:PT1H",
    ...eventBlocks,
    "END:VCALENDAR",
  ];
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

export async function GET() {
  const headers = {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": 'inline; filename="crumb-orders.ics"',
    "Cache-Control": "no-store, max-age=0",
  };

  if (!isSupabaseConfigured || !supabase) {
    return new NextResponse(buildCalendar([]), { status: 200, headers });
  }

  const { data, error } = await supabase
    .from("orders")
    .select(
      `
      id, customer_name, due_date, status, notes, created_at,
      order_items (
        quantity,
        recipe:recipes (
          name
        )
      )
    `
    )
    .in("status", ["pending", "baking"])
    .order("due_date", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) {
    return new NextResponse(`Failed to load orders: ${error.message}`, {
      status: 500,
      headers: { "Cache-Control": "no-store, max-age=0" },
    });
  }

  const dtStamp = formatUtcTimestamp(new Date());
  const eventBlocks: string[] = [];

  for (const order of data ?? []) {
    const rawItems = Array.isArray(order.order_items) ? order.order_items : [];
    const items = rawItems
      .map((oi) => {
        const rec = Array.isArray(oi.recipe) ? oi.recipe[0] : oi.recipe;
        if (!rec?.name) return null;
        return {
          name: rec.name as string,
          qty: Number(oi.quantity),
        };
      })
      .filter((x): x is { name: string; qty: number } => x !== null);

    const itemsSummary =
      items.length > 0
        ? items.map((i) => `${formatQuantity(i.qty)}× ${i.name}`).join(", ")
        : "No items listed";

    const summary = `Bake: ${order.customer_name} (${itemsSummary})`;
    const statusLabel =
      order.status === "baking" ? "Baking" : "Pending";

    const descriptionLines = [
      `Status: ${statusLabel}`,
      "",
      "Cakes ordered:",
      ...(items.length > 0
        ? items.map((i) => `- ${formatQuantity(i.qty)}× ${i.name}`)
        : ["- None listed"]),
    ];

    if (order.notes && order.notes.trim().length > 0) {
      descriptionLines.push("", `Notes: ${order.notes.trim()}`);
    }

    const dtStart = formatDateCompact(order.due_date);
    const dtEnd = addDaysCompact(order.due_date, 1);

    eventBlocks.push(
      "BEGIN:VEVENT",
      `UID:${order.id}@bake-prep`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${dtStart}`,
      `DTEND;VALUE=DATE:${dtEnd}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(descriptionLines.join("\n"))}`,
      "STATUS:CONFIRMED",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeIcsText(`Reminder: ${summary}`)}`,
      "TRIGGER:-P1D",
      "END:VALARM",
      "END:VEVENT"
    );
  }

  return new NextResponse(buildCalendar(eventBlocks), { status: 200, headers });
}
