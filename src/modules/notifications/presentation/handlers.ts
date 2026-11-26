import "server-only";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { defineAction } from "@/core/http/action";
import { container } from "@/server/container";

export const markNotificationsRead = defineAction(
  {
    access: "authenticated",
    input: z.object({ id: z.string().min(1).optional() }),
  },
  async ({ id }, { actor }) => {
    await container().notifications.repo.markRead(actor.id, id ? [id] : undefined);
    revalidatePath("/", "layout");
  },
);
