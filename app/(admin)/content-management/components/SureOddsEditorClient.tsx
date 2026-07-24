"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { ChangeEvent } from "react";
import { toast } from "sonner";

import {
  defaultSureOddForm,
  fetchSureOdd,
  normalizeSureOddForm,
  saveSureOdd,
  type SureOddFormValue,
} from "../sure-odds/api";

export default function SureOddsEditorClient({
  mode,
  sureOddId,
}: {
  mode: "add" | "edit";
  sureOddId?: string;
}) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [formData, setFormData] = useState<SureOddFormValue>(() => ({
    ...defaultSureOddForm,
    id: sureOddId,
  }));
  const [loading, setLoading] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSureOdd() {
      if (mode !== "edit" || !sureOddId) {
        setLoading(false);
        setFormData({ ...defaultSureOddForm, id: sureOddId });
        return;
      }

      setLoading(true);
      try {
        const sureOdd = await fetchSureOdd(sureOddId);
        if (!cancelled) {
          setFormData(normalizeSureOddForm(sureOdd ?? { id: sureOddId }));
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load sure odd");
          setFormData(normalizeSureOddForm({ id: sureOddId }));
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void loadSureOdd();

    return () => {
      cancelled = true;
    };
  }, [mode, sureOddId]);

  function updateValue(key: keyof SureOddFormValue, value: string) {
    setFormData((current) => ({ ...current, [key]: value }));
  }

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateValue("banner", String(reader.result ?? ""));
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    if (!formData.title.trim() || !formData.amount || !formData.banner) {
      toast.error("Title, amount, and image are required");
      return;
    }

    setSaving(true);
    try {
      await saveSureOdd(formData);
      toast.success("Sure odds has been saved!");
      router.push("/content-management/sure-odds");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save sure odd");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
      <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
        <h2 className="text-base font-semibold text-gray-900 dark:text-white">
          {mode === "add" ? "Add New" : "Edit Sure Odds"}
        </h2>
      </div>
      {loading ? (
        <div className="p-5 text-sm text-gray-500 dark:text-gray-400">Loading Please wait....</div>
      ) : (
      <form className="space-y-5 p-5" onSubmit={(event) => void handleSubmit(event)}>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Title
          <input value={formData.title} onChange={(event) => updateValue("title", event.target.value)} className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900" />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Amount
          <input value={formData.amount} onChange={(event) => updateValue("amount", event.target.value)} className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900" inputMode="decimal" />
        </label>
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          Content
          <textarea value={formData.description} onChange={(event) => updateValue("description", event.target.value)} className="mt-2 min-h-44 w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900" />
        </label>

        <div className="grid gap-4 md:grid-cols-[160px_minmax(0,1fr)]">
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 dark:border-gray-800 dark:bg-gray-900">
            {formData.banner ? (
              <Image
                src={formData.banner}
                alt="Sure odds preview"
                width={320}
                height={112}
                unoptimized
                className="h-28 w-full rounded-md object-cover"
              />
            ) : (
              <div className="flex h-28 items-center justify-center rounded-md border border-dashed border-gray-300 text-sm text-gray-500 dark:border-gray-700">No image</div>
            )}
          </div>
          <div className="flex flex-col justify-center gap-3">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Select Image</label>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => fileRef.current?.click()} className="rounded-md border border-gray-300 px-4 py-2 text-sm font-medium dark:border-gray-700">Choose File</button>
              <input value={formData.banner} onChange={(event) => updateValue("banner", event.target.value)} className="h-10 min-w-72 flex-1 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900" />
            </div>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <button type="submit" disabled={saving} className="rounded-md bg-success-500 px-4 py-2 text-sm font-medium text-white hover:bg-success-600 disabled:cursor-not-allowed disabled:opacity-60">{saving ? "Saving..." : "Save"}</button>
          <Link href="/content-management/sure-odds" className="rounded-md border border-gray-300 px-4 py-2 text-center text-sm font-medium dark:border-gray-700">Cancel</Link>
        </div>
      </form>
      )}
    </section>
  );
}
