"use client";

import { useActionState } from "react";
import { Copy, Loader2 } from "lucide-react";

import { duplicateProject, type DuplicateProjectState } from "@/app/proyek/[id]/actions";
import { OnlineOnlyHint } from "@/components/local/online-only";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/local/replica-store";

const initialState: DuplicateProjectState = {};

/** Tombol untuk menyalin proyek ini beserta semua catatan & foto notanya. */
export function DuplicateProjectButton({ projectId }: { projectId: string }) {
  const [state, formAction, pending] = useActionState(duplicateProject, initialState);
  const online = useOnline();

  return (
    <form action={formAction} className="flex flex-col gap-2">
      <input type="hidden" name="projectId" value={projectId} />
      <OnlineOnlyHint action="Menduplikasi proyek" className="justify-center" />
      <Button type="submit" variant="outline" disabled={pending || !online} className="h-12 w-full text-base">
        {pending ? <Loader2 className="animate-spin" aria-hidden /> : <Copy aria-hidden />}
        {pending ? "Menduplikasi…" : "Duplikat proyek"}
      </Button>
      <p className="text-center text-xs text-muted-foreground">
        Membuat salinan lengkap dengan semua transaksi dan foto nota. Di rekap, transaksinya terhitung
        di kedua proyek.
      </p>
      {state.error && (
        <p role="alert" className="text-center text-sm text-destructive">
          {state.error}
        </p>
      )}
    </form>
  );
}
