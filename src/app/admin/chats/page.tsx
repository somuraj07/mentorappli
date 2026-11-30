import type { Metadata } from "next";
import { ChatListView } from "@/components/chat/chat-list-view";
import { requirePortal } from "@/modules/identity/presentation/guards";

export const metadata: Metadata = { title: "Chats" };
export const dynamic = "force-dynamic";

export default async function AdminChatsPage({ searchParams }: { searchParams: Promise<{ scope?: string; q?: string }> }) {
  const actor = await requirePortal("ADMIN");
  return <ChatListView basePath="/admin" timeZone={actor.timezone} sp={await searchParams} />;
}
