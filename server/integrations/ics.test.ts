import { describe, expect, it, vi } from "vitest";
import {
  fetchIcsEvents,
  parseIcs,
  parseIcsDate,
  unescapeIcsText,
} from "./ics";

const SAMPLE = [
  "BEGIN:VCALENDAR",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "UID:event-1",
  "SUMMARY:Big Dig Energy vs. Blockbusters",
  "LOCATION:MS Court 3\\, St. Louis Park Middle School",
  "DESCRIPTION:Fall Co-Rec C - 2026- 27 Indoor Volleyball",
  "DTSTART:20261014T231500Z",
  "DTEND:20261015T001500Z",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "UID:event-2",
  "SUMMARY:Folded",
  "  Team vs. Home Team",
  "DESCRIPTION:Line one\\nLine two",
  "DTSTART:20261015T011500Z",
  "STATUS:CANCELLED",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("parseIcs", () => {
  it("parses events, unescapes text, and handles UTC dates", () => {
    const events = parseIcs(SAMPLE);
    expect(events).toHaveLength(2);
    expect(events[0]).toMatchObject({
      uid: "event-1",
      summary: "Big Dig Energy vs. Blockbusters",
      location: "MS Court 3, St. Louis Park Middle School",
      description: "Fall Co-Rec C - 2026- 27 Indoor Volleyball",
      startsAt: new Date("2026-10-14T23:15:00Z"),
      endsAt: new Date("2026-10-15T00:15:00Z"),
      cancelled: false,
    });
  });

  it("unfolds continued lines, unescapes newlines, and reads STATUS:CANCELLED", () => {
    const events = parseIcs(SAMPLE);
    expect(events[1]).toMatchObject({
      uid: "event-2",
      summary: "Folded Team vs. Home Team",
      description: "Line one\nLine two",
      endsAt: null,
      cancelled: true,
    });
  });

  it("ignores events without uid, summary, or valid DTSTART", () => {
    const events = parseIcs(
      [
        "BEGIN:VEVENT",
        "SUMMARY:No UID",
        "DTSTART:20261014T231500Z",
        "END:VEVENT",
        "BEGIN:VEVENT",
        "UID:x",
        "SUMMARY:Bad date",
        "DTSTART:nope",
        "END:VEVENT",
      ].join("\n"),
    );
    expect(events).toEqual([]);
  });
});

describe("ics helpers", () => {
  it("unescapes text values", () => {
    expect(unescapeIcsText("a\\,b\\;c\\\\d\\ne")).toBe("a,b;c\\d\ne");
  });

  it("parses date-only and timed values", () => {
    expect(parseIcsDate("20261014")).toEqual(new Date("2026-10-14T00:00:00Z"));
    expect(parseIcsDate("20261014T231500Z")).toEqual(
      new Date("2026-10-14T23:15:00Z"),
    );
    expect(parseIcsDate("nope")).toBeNull();
  });
});

describe("fetchIcsEvents", () => {
  it("sends a User-Agent and parses the response", async () => {
    const fetchImpl = vi.fn(async () => new Response(SAMPLE, { status: 200 }));
    const events = await fetchIcsEvents("https://example.test/feed.ics", fetchImpl as unknown as typeof fetch);
    expect(events).toHaveLength(2);
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const headers = init.headers as Record<string, string>;
    expect(headers["User-Agent"]).toContain("TeamManager");
    expect(headers.Accept).toContain("text/calendar");
  });

  it("throws on HTTP errors or non-iCal responses", async () => {
    await expect(
      fetchIcsEvents("https://example.test", (async () =>
        new Response("nope", { status: 500 })) as unknown as typeof fetch),
    ).rejects.toThrow("Calendar feed request failed (500).");

    await expect(
      fetchIcsEvents("https://example.test", (async () =>
        new Response("<html>blocked</html>", { status: 200 })) as unknown as typeof fetch),
    ).rejects.toThrow("did not return iCalendar data");
  });
});
