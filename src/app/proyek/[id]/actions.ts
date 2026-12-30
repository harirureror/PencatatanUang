"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import type { ProjectFormState } from "@/app/proyek/baru/actions";
import { getCurrentUserId } from "@/server/current-user";
import { parseProjectStatus, validateProjectInput } from "@/server/project-input";
import {
  deleteProject as removeProject,
  duplicateProject as copyProject,
  ProjectArchivedError,
  ProjectNotFoundError,
  setActiveProject,
  updateProject as saveProject,
} from "@/server/projects";

export type SetActiveState = { error?: string };

export async function makeProjectActive(
  _prev: SetActiveState,
  formData: FormData,
): Promise<SetActiveState> {
  try {
    await setActiveProject(await getCurrentUserId(), String(formData.get("projectId") ?? ""));
  } catch (error) {
    if (error instanceof ProjectNotFoundError || error instanceof ProjectArchivedError) {
      return { error: error.message };
    }
    throw error;
  }
  revalidatePath("/", "layout");
  return {};
}

export async function updateProject(
  _prev: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const id = String(formData.get("projectId") ?? "");
  const result = validateProjectInput(Object.fromEntries(formData));
  if ("errors" in result) return { errors: result.errors };
  const status = parseProjectStatus(formData.get("status"));
  if (!status) return { error: "Pilih status proyek." };

  const saved = await saveProject(await getCurrentUserId(), id, { ...result.data, status });
  if (!saved) return { error: new ProjectNotFoundError().message };
  revalidatePath("/", "layout");
  redirect(`/proyek/${id}`);
}

export type DuplicateProjectState = { error?: string };

export async function duplicateProject(
  _prev: DuplicateProjectState,
  formData: FormData,
): Promise<DuplicateProjectState> {
  const copy = await copyProject(await getCurrentUserId(), String(formData.get("projectId") ?? ""));
  if (!copy) return { error: new ProjectNotFoundError().message };
  revalidatePath("/", "layout");
  // Langsung ke form ubah salinannya, supaya nama & tanggal bisa disesuaikan.
  redirect(`/proyek/${copy.id}/ubah`);
}

export type DeleteProjectState = { error?: string };

export async function deleteProject(
  _prev: DeleteProjectState,
  formData: FormData,
): Promise<DeleteProjectState> {
  const deleted = await removeProject(await getCurrentUserId(), String(formData.get("projectId") ?? ""));
  if (!deleted) return { error: new ProjectNotFoundError().message };
  revalidatePath("/", "layout");
  redirect("/proyek");
}
