import {
  BellOff,
  BriefcaseBusiness,
  Building2,
  HandHeart,
  HeartHandshake,
  House,
  Landmark,
  Layers,
  Network,
  Rocket,
  ShieldCheck,
  Sparkles,
  Sunrise,
  TriangleAlert,
  UsersRound,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Startup: Rocket,
  "Political strategy": Landmark,
  "Business strategies": BriefcaseBusiness,
  "Office politics": Building2,
  "Emotional support": HeartHandshake,
  "Society related problems": UsersRound,
  "Moral support": HandHeart,
  "Workplace politics": Network,
  "Departmental politics": Layers,
  "Family side problems": House,
  "Protection from enemies": ShieldCheck,
  "Avoid unnecessary disturbance": BellOff,
  "Avoid dangers & risky situations": TriangleAlert,
  "Avoid depression circumstances": Sunrise,
};

export function CategoryIcon({ category, className }: { category: string; className?: string }) {
  const Icon = ICONS[category] ?? Sparkles;
  return <Icon className={className} strokeWidth={1.6} aria-hidden />;
}

/** Topic groups, each with its own banner tint so a card's area reads at a glance. */
export type TopicGroup = "work" | "public" | "personal";

const GROUP: Record<string, TopicGroup> = {
  Startup: "work",
  "Business strategies": "work",
  "Office politics": "work",
  "Workplace politics": "work",
  "Departmental politics": "work",
  "Political strategy": "public",
  "Society related problems": "public",
  "Protection from enemies": "public",
  "Avoid dangers & risky situations": "public",
  "Family side problems": "personal",
  "Emotional support": "personal",
  "Moral support": "personal",
  "Avoid depression circumstances": "personal",
  "Avoid unnecessary disturbance": "personal",
};

export const GROUP_LABEL: Record<TopicGroup, string> = {
  work: "Work & business",
  public: "Politics & society",
  personal: "Family & personal",
};

/** Banner gradient per group. White text on each passes 4.5:1. */
export const GROUP_BANNER: Record<TopicGroup, string> = {
  work: "bg-[radial-gradient(90%_140%_at_90%_10%,#6fa35a_0%,transparent_60%),linear-gradient(120deg,#173a20_0%,#234d2c_55%,#2f6b3a_100%)]",
  public: "bg-[radial-gradient(90%_140%_at_90%_10%,#5f93b5_0%,transparent_60%),linear-gradient(120deg,#143349_0%,#1f4f6e_55%,#2a6688_100%)]",
  personal: "bg-[radial-gradient(90%_140%_at_90%_10%,#d29a5c_0%,transparent_60%),linear-gradient(120deg,#5a3212_0%,#7f4a1b_55%,#9a5d24_100%)]",
};

export function topicGroup(category: string | undefined): TopicGroup {
  return (category && GROUP[category]) || "work";
}


/** Deep ink per group, for the icon on the tile. */
export const GROUP_INK: Record<TopicGroup, string> = {
  work: "text-[#2a5a33]",
  public: "text-[#24506a]",
  personal: "text-[#7a4a1c]",
};

/** One line per topic for the card: what a session on it actually covers. */
const TAGLINE: Record<string, string> = {
  Startup: "Validate the idea, find co-founders, plan the first hires.",
  "Political strategy": "Campaign planning, alliances and reading the room.",
  "Business strategies": "Growth, pricing and the hard calls at a crossroads.",
  "Office politics": "Handle a difficult boss or a rival with a clear head.",
  "Emotional support": "A calm, private space to talk through a heavy week.",
  "Society related problems": "Navigate community pressure and social conflict.",
  "Moral support": "Someone steady in your corner when it matters.",
  "Workplace politics": "Get credit for your work and protect your position.",
  "Departmental politics": "Work across teams, budgets and turf wars.",
  "Family side problems": "Rifts, expectations and difficult conversations at home.",
  "Protection from enemies": "Spot threats early and plan how to respond.",
  "Avoid unnecessary disturbance": "Set boundaries and cut out the noise.",
  "Avoid dangers & risky situations": "Think through risks before you commit.",
  "Avoid depression circumstances": "Notice the slide early and build steadier days.",
};

export function topicTagline(topic: string): string {
  return TAGLINE[topic] ?? "Private, one-to-one guidance by chat or call.";
}

