"use client";

import { useState, useTransition } from "react";
import { ListChecks, Pencil, Trash2 } from "lucide-react";

import { batchDeleteTransactions, batchUpdateTransactions, type BatchResult } from "@/app/proyek/[id]/actions";
import { OnlineOnlyHint } from "@/components/local/online-only";
import { TransactionList } from "@/components/transaksi/transaction-list";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useOnline } from "@/lib/local/replica-store";
import type { Category, Receipt, Transaction } from "@/lib/types";

const SELECT_CLASS =
  "h-11 w-full rounded-lg border border-input bg-background px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50";

const emptyChanges = { categoryId: "", transactionDate: "", projectId: "" };

/** Daftar transaksi di detail proyek, dengan mode edit cepat (ubah & hapus banyak sekaligus). */
export function ProjectTransactions({
  transactions,
  categories,
  receiptsByTransaction,
  interactive,
  total,
  otherProjects,
  today,
}: {
  transactions: Transaction[];
  categories: Category[];
  receiptsByTransaction: Record<string, Receipt[]>;
  interactive: boolean;
  total: number;
  /** Tujuan pindah: proyek lain yang tidak diarsipkan. */
  otherProjects: { id: string; name: string }[];
  today: string;
}) {
  const [selecting, setSelecting] = useState(false);
  const [ids, setIds] = useState<Set<string>>(new Set());
  const [dialog, setDialog] = useState<"edit" | "delete" | null>(null);
  const [changes, setChanges] = useState(emptyChanges);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();
  const online = useOnline();

  // Hanya yang masih ada di daftar (bisa terhapus di perangkat lain).
  const selected = transactions.filter((t) => ids.has(t.id));
  const types = new Set(selected.map((t) => t.type));
  const categoryOptions = types.size === 1 ? categories.filter((c) => types.has(c.type)) : [];
  const allSelected = selected.length === transactions.length;
  const hasChanges = Object.values(changes).some(Boolean);

  function stop() {
    setSelecting(false);
    setIds(new Set());
    setDialog(null);
  }

  function open(which: "edit" | "delete") {
    setChanges(emptyChanges);
    setError(undefined);
    setDialog(which);
  }

  function run(action: () => Promise<BatchResult>) {
    startTransition(async () => {
      const result = await action();
      if (result.error) setError(result.error);
      else stop();
    });
  }

  const toggle = (id: string) =>
    setIds((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const selectedIds = selected.map((t) => t.id);

  return (
    <>
      <div className="flex items-center gap-2 px-1">
        <h2 id="transaksi-proyek" className="text-base font-semibold">
          Transaksi
        </h2>
        <p className="mr-auto text-xs text-muted-foreground">{total} catatan</p>
        <Button variant="outline" size="sm" onClick={selecting ? stop : () => setSelecting(true)}>
          {!selecting && <ListChecks aria-hidden />}
          {selecting ? "Selesai" : "Edit cepat"}
        </Button>
      </div>

      <TransactionList
        transactions={transactions}
        categories={categories}
        receiptsByTransaction={receiptsByTransaction}
        interactive={interactive}
        selection={selecting ? { ids, toggle } : undefined}
      />

      {selecting && (
        <div className="sticky bottom-0 z-10 -mx-4 flex flex-col gap-2 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <OnlineOnlyHint action="Edit cepat" className="justify-center" />
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium" aria-live="polite">
              {selected.length} dipilih
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIds(allSelected ? new Set() : new Set(transactions.map((t) => t.id)))}
            >
              {allSelected ? "Batalkan semua" : "Pilih semua"}
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Button
              variant="outline"
              className="h-11"
              disabled={selected.length === 0 || !online}
              onClick={() => open("edit")}
            >
              <Pencil aria-hidden />
              Ubah
            </Button>
            <Button
              variant="destructive"
              className="h-11"
              disabled={selected.length === 0 || !online}
              onClick={() => open("delete")}
            >
              <Trash2 aria-hidden />
              Hapus
            </Button>
          </div>
        </div>
      )}

      <Dialog open={dialog === "edit"} onOpenChange={(o) => !o && setDialog(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ubah {selected.length} catatan</DialogTitle>
            <DialogDescription>Isi hanya yang ingin diganti; yang dibiarkan tidak berubah.</DialogDescription>
          </DialogHeader>
          <form
            className="flex flex-col gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              run(() => batchUpdateTransactions(selectedIds, changes));
            }}
          >
            <div className="flex flex-col gap-2">
              <Label htmlFor="batch-category">Kategori</Label>
              <select
                id="batch-category"
                className={SELECT_CLASS}
                value={changes.categoryId}
                disabled={categoryOptions.length === 0}
                onChange={(e) => setChanges((c) => ({ ...c, categoryId: e.target.value }))}
              >
                <option value="">Tidak diubah</option>
                {categoryOptions.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {types.size > 1 && (
                <p className="text-xs text-muted-foreground">
                  Pilihan berisi pemasukan dan pengeluaran, jadi kategori tidak bisa diganti sekaligus.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="batch-date">Tanggal</Label>
              <Input
                id="batch-date"
                type="date"
                max={today}
                className="h-11"
                value={changes.transactionDate}
                onChange={(e) => setChanges((c) => ({ ...c, transactionDate: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="batch-project">Pindahkan ke proyek</Label>
              <select
                id="batch-project"
                className={SELECT_CLASS}
                value={changes.projectId}
                disabled={otherProjects.length === 0}
                onChange={(e) => setChanges((c) => ({ ...c, projectId: e.target.value }))}
              >
                <option value="">Tidak dipindah</option>
                {otherProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button type="submit" className="h-11" disabled={pending || !hasChanges || !online}>
              {pending ? "Menyimpan…" : "Terapkan"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={dialog === "delete"} onOpenChange={(o) => !o && setDialog(null)}>
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus {selected.length} catatan?</AlertDialogTitle>
            <AlertDialogDescription>
              Foto struknya ikut terhapus dan saldo proyek dihitung ulang. Tindakan ini tidak bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-10">Batal</AlertDialogCancel>
            <Button
              className="h-10 bg-destructive text-white hover:bg-destructive/85"
              disabled={pending || !online}
              onClick={() => run(() => batchDeleteTransactions(selectedIds))}
            >
              {pending ? "Menghapus…" : "Ya, hapus"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
