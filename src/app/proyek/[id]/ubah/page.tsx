import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { ArrowLeft } from "lucide-react";

import { ProjectForm } from "@/components/proyek/project-form";
import { todayISO } from "@/lib/format";
import { getCurrentUserId } from "@/server/current-user";
import { getActiveProject, getProject } from "@/server/projects";

export const metadata = { title: "Ubah proyek · UangLapangan" };

export default async function UbahProyekPage({ params }: PageProps<"/proyek/[id]/ubah">) {
  await connection();
  const { id } = await params;
  const userId = await getCurrentUserId();
  const [project, activeProject] = await Promise.all([getProject(userId, id), getActiveProject(userId)]);
  if (!project) notFound();

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-5 px-4 pt-4 pb-6">
      <header className="flex items-center gap-3">
        <Link
          href={`/proyek/${project.id}`}
          aria-label="Kembali ke detail proyek"
          className="flex size-10 items-center justify-center rounded-full hover:bg-muted"
        >
          <ArrowLeft className="size-5" />
        </Link>
        <div className="min-w-0">
          <h1 className="text-lg font-semibold">Ubah proyek</h1>
          <p className="truncate text-sm text-muted-foreground">{project.name}</p>
        </div>
      </header>

      <ProjectForm today={todayISO()} project={project} active={project.id === activeProject?.id} />
    </main>
  );
}
