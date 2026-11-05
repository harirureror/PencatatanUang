"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { getCurrentUserId } from "@/server/current-user";
import { validateProjectInput, type ProjectFieldErrors } from "@/server/project-input";
import { createProject as saveProject } from "@/server/projects";

/** Juga dipakai form ubah proyek; `error` = pesan umum (mis. proyek sudah dihapus). */
export type ProjectFormState = { errors?: ProjectFieldErrors; error?: string };

export async function createProject(
  _prev: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const result = validateProjectInput(Object.fromEntries(formData));
  if ("errors" in result) return { errors: result.errors };

  await saveProject(await getCurrentUserId(), result.data, {
    makeActive: formData.get("makeActive") === "on",
  });
  revalidatePath("/", "layout");
  redirect("/proyek");
}
