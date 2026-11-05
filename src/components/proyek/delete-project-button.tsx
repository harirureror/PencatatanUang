"use client";

import { useActionState } from "react";
import { Trash2 } from "lucide-react";

import { deleteProject, type DeleteProjectState } from "@/app/proyek/[id]/actions";
import { OnlineOnlyHint } from "@/components/local/online-only";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { useOnline } from "@/lib/local/replica-store";

const initialState: DeleteProjectState = {};

/** Hapus proyek beserta semua catatan & foto struknya, setelah dikonfirmasi. */
export function DeleteProjectButton({
  projectId,
  name,
  transactionCount,
  active,
}: {
  projectId: string;
  name: string;
  transactionCount: number;
  /** Proyek ini sedang jadi proyek aktif. */
  active: boolean;
}) {
  const [state, formAction, pending] = useActionState(deleteProject, initialState);
  const online = useOnline();

  return (
    <div className="flex flex-col gap-2">
      <OnlineOnlyHint action="Menghapus proyek" className="justify-center" />
      <AlertDialog>
        <AlertDialogTrigger
          disabled={!online}
          render={<Button variant="destructive" className="h-12 w-full text-base" />}
        >
          <Trash2 aria-hidden />
          Hapus proyek
        </AlertDialogTrigger>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogMedia className="bg-destructive/10 text-destructive">
              <Trash2 />
            </AlertDialogMedia>
            <AlertDialogTitle>Hapus proyek ini?</AlertDialogTitle>
            <AlertDialogDescription>
              {name}
              {transactionCount > 0
                ? ` beserta ${transactionCount} catatan transaksi dan foto struknya akan dihapus.`
                : " akan dihapus."}
              {active && " Proyek aktif akan dikosongkan."} Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <form action={formAction} className="contents">
            <input type="hidden" name="projectId" value={projectId} />
            {state.error && (
              <p role="alert" className="text-sm text-destructive">
                {state.error}
              </p>
            )}
            <AlertDialogFooter>
              <AlertDialogCancel className="h-10">Batal</AlertDialogCancel>
              <Button
                type="submit"
                disabled={pending || !online}
                className="h-10 bg-destructive text-white hover:bg-destructive/85"
              >
                {pending ? "Menghapus…" : "Ya, hapus"}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
