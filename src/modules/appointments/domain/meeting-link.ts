import { ValidationError } from "@/core/errors/app-error";

export const MeetingProvider = {
  GOOGLE_MEET: "GOOGLE_MEET",
  ZOOM: "ZOOM",
  MICROSOFT_TEAMS: "MICROSOFT_TEAMS",
  OTHER: "OTHER",
} as const;

export type MeetingProvider = (typeof MeetingProvider)[keyof typeof MeetingProvider];

export const MEETING_PROVIDER_LABEL: Record<MeetingProvider, string> = {
  GOOGLE_MEET: "Google Meet",
  ZOOM: "Zoom",
  MICROSOFT_TEAMS: "Microsoft Teams",
  OTHER: "Other link",
};

const hostRules: Record<Exclude<MeetingProvider, "OTHER">, (host: string) => boolean> = {
  GOOGLE_MEET: (h) => h === "meet.google.com",
  ZOOM: (h) => h === "zoom.us" || h.endsWith(".zoom.us"),
  MICROSOFT_TEAMS: (h) => h === "teams.microsoft.com" || h === "teams.live.com",
};

/** A validated, https-only link whose host matches the chosen provider. */
export class MeetingLink {
  private constructor(
    readonly provider: MeetingProvider,
    readonly url: string,
  ) {}

  static create(provider: MeetingProvider, raw: string): MeetingLink {
    let url: URL;
    try {
      url = new URL(raw.trim());
    } catch {
      throw new ValidationError("Enter a full meeting URL.", { meetingUrl: ["Enter a full URL, starting with https://"] });
    }

    if (url.protocol !== "https:") {
      throw new ValidationError("Meeting links must use https.", { meetingUrl: ["Use an https:// link"] });
    }

    if (provider !== "OTHER" && !hostRules[provider](url.hostname.toLowerCase())) {
      throw new ValidationError("That link doesn't match the selected provider.", {
        meetingUrl: [`This doesn't look like a ${MEETING_PROVIDER_LABEL[provider]} link`],
      });
    }

    return new MeetingLink(provider, url.toString());
  }

  static rehydrate(provider: MeetingProvider, url: string) {
    return new MeetingLink(provider, url);
  }
}
