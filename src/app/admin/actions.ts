"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/action-result";
import { AuthError, assertAdmin } from "@/server/session";
import { setFeatured } from "@/server/profile-service";

export async function setFeaturedAction(profileId: string, featured: boolean): Promise<ActionResult> {
  try {
    await assertAdmin(); // students get an error here even if they call the action directly
    await setFeatured(z.string().min(1).parse(profileId), z.boolean().parse(featured));
    revalidatePath("/admin");
    revalidatePath("/students");
    return { ok: true, message: featured ? "Badge granted." : "Badge removed." };
  } catch (err) {
    if (err instanceof AuthError) return { ok: false, error: err.message };
    console.error(err);
    return { ok: false, error: "Could not update the badge." };
  }
}
