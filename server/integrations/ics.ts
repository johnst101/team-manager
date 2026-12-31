export interface IcsEvent {
  uid: string;
  summary: string;
  description: string;
  location: string;
  startsAt: Date;
  endsAt: Date | null;
  cancelled: boolean;
}

/** Unescapes iCalendar TEXT values (backslash escapes). */
export function unescapeIcsText(value: string): string {
  return value.replace(/\\([\\;,nN])/g, (_, char: string) =>
    char === "n" || char === "N" ? "\n" : char,
  );
}

/** Parses an iCal date/time value into a UTC Date. Floating times are treated as UTC. */
export function parseIcsDate(value: string): Date | null {
  const match = /^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?)?/.exec(
    value.trim(),
  );
  if (!match) return null;
  const [, year, month, day, hour, minute, second] = match;
  const date = new Date(
    Date.UTC(
      Number(year),
      Number(month) - 1,
      Number(day),
      hour ? Number(hour) : 0,
      minute ? Number(minute) : 0,
      second ? Number(second) : 0,
    ),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Minimal, dependency-free iCalendar parser for the league feed: handles CRLF,
 * folded lines, escaped TEXT values, UTC dates, and VEVENT STATUS:CANCELLED.
 */
export function parseIcs(text: string): IcsEvent[] {
  const rawLines = text
    .replace(/\r\n/g, "\n")
    .replace(/\r/g, "\n")
    .split("\n");

  // Unfold continuation lines (RFC 5545: lines starting with space or tab).
  const lines: string[] = [];
  for (const line of rawLines) {
    if ((line.startsWith(" ") || line.startsWith("\t")) && lines.length > 0) {
      lines[lines.length - 1] += line.slice(1);
    } else {
      lines.push(line);
    }
  }

  const events: IcsEvent[] = [];
  let inEvent = false;
  let props: Record<string, string> = {};

  for (const line of lines) {
    if (line === "BEGIN:VEVENT") {
      inEvent = true;
      props = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (inEvent) {
        const event = toEvent(props);
        if (event) events.push(event);
      }
      inEvent = false;
      continue;
    }
    if (!inEvent) continue;

    const colon = line.indexOf(":");
    if (colon === -1) continue;
    const left = line.slice(0, colon);
    const value = line.slice(colon + 1);
    const name = left.split(";")[0]?.toUpperCase();
    if (name) props[name] = value;
  }

  return events;
}

function toEvent(props: Record<string, string>): IcsEvent | null {
  const uid = props.UID?.trim();
  const summary = unescapeIcsText(props.SUMMARY ?? "").trim();
  const startsAt = props.DTSTART ? parseIcsDate(props.DTSTART) : null;
  if (!uid || !summary || !startsAt) return null;

  return {
    uid,
    summary,
    description: unescapeIcsText(props.DESCRIPTION ?? "").trim(),
    location: unescapeIcsText(props.LOCATION ?? "").trim(),
    startsAt,
    endsAt: props.DTEND ? parseIcsDate(props.DTEND) : null,
    cancelled: (props.STATUS ?? "").trim().toUpperCase() === "CANCELLED",
  };
}

/** Fetches an iCal feed and parses its VEVENTs. Sets UA (some feeds sit behind Cloudflare). */
export async function fetchIcsEvents(
  url: string,
  fetchImpl: typeof fetch = fetch,
): Promise<IcsEvent[]> {
  const response = await fetchImpl(url, {
    headers: {
      "User-Agent": "TeamManagerCalendarSync/1.0",
      Accept: "text/calendar,text/plain;q=0.9,*/*;q=0.8",
    },
    redirect: "follow",
  });
  if (!response.ok) {
    throw new Error(`Calendar feed request failed (${response.status}).`);
  }
  const text = await response.text();
  if (!text.includes("BEGIN:VCALENDAR")) {
    throw new Error("Calendar feed did not return iCalendar data.");
  }
  return parseIcs(text);
}
