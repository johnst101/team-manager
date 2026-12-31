import type { IcsEvent } from "./ics";
import { fetchIcsEvents } from "./ics";
import type { LeagueFeed } from "../services/scheduleService";

/** League calendar feed adapter backed by the iCal endpoint. */
export class IcsLeagueFeed implements LeagueFeed {
  constructor(
    private readonly url: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  fetchEvents(): Promise<IcsEvent[]> {
    return fetchIcsEvents(this.url, this.fetchImpl);
  }
}
