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
  work: "bg-[linear-gradient(120deg,#1d5235_0%,#2f7d4f_60%,#3f9163_100%)]",
  public: "bg-[linear-gradient(120deg,#173f5a_0%,#24618a_60%,#2f73a0_100%)]",
  personal: "bg-[linear-gradient(120deg,#6b3d14_0%,#94561d_60%,#a86424_100%)]",
};

export function topicGroup(category: string | undefined): TopicGroup {
  return (category && GROUP[category]) || "work";
}
