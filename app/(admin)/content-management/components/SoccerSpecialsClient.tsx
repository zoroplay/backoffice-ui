"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";

import {
  buildSettlementPayload,
  deleteSoccerSpecial,
  deleteSoccerSpecialCategory,
  fetchSoccerSpecialCategories,
  saveSoccerSpecial,
  saveSoccerSpecialCategory,
  settleSoccerSpecial,
  type SoccerSpecial,
  type SoccerSpecialCategory,
  type SoccerSpecialForm,
  type SoccerSpecialSettlement,
} from "../api";

const emptySpecialForm = (): SoccerSpecialForm => ({
  category_id: "",
  start_date: "",
  title: "",
  description: "",
  status: "1",
  id: "",
  markets: [{ name: "", odds: "" }],
});

function trimName(value: string, limit = 40) {
  return value.length > limit ? `${value.slice(0, limit - 3)}...` : value;
}

export default function SoccerSpecialsClient() {
  const [categories, setCategories] = useState<SoccerSpecialCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [selectedSpecial, setSelectedSpecial] = useState<SoccerSpecial | null>(null);
  const [settlementRows, setSettlementRows] = useState<SoccerSpecialSettlement>([]);
  const [specialForm, setSpecialForm] = useState<SoccerSpecialForm>(emptySpecialForm);
  const [categoryForm, setCategoryForm] = useState({ category_name: "", id: "" });
  const [loading, setLoading] = useState(true);
  const [savingSpecial, setSavingSpecial] = useState(false);
  const [savingCategory, setSavingCategory] = useState(false);
  const [settling, setSettling] = useState(false);

  const filteredSpecials = useMemo(() => {
    const category =
      categories.find((item) => item.id === selectedCategoryId) ?? categories[0] ?? null;
    return category?.specials ?? [];
  }, [categories, selectedCategoryId]);

  useEffect(() => {
    void loadCategories();
  }, []);

  async function loadCategories() {
    setLoading(true);
    try {
      const result = await fetchSoccerSpecialCategories();
      setCategories(result);
      setSelectedCategoryId((current) => current || result[0]?.id || "");
      setSpecialForm((current) => ({
        ...current,
        category_id: current.category_id || result[0]?.id || "",
      }));
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to load soccer special categories"
      );
    } finally {
      setLoading(false);
    }
  }

  function resetSpecialForm(nextCategoryId?: string) {
    setSpecialForm({
      ...emptySpecialForm(),
      category_id: nextCategoryId ?? selectedCategoryId ?? categories[0]?.id ?? "",
    });
  }

  function startEditSpecial(special: SoccerSpecial) {
    setSpecialForm({
      category_id: special.categoryId,
      start_date: special.startDate,
      title: special.name,
      description: special.description,
      status: special.status || "1",
      id: special.id,
      markets: special.markets.length
        ? special.markets.map((market) => ({
            id: market.id,
            name: market.name,
            odds: market.odds,
          }))
        : [{ name: "", odds: "" }],
    });
  }

  function openSettlementModal(special: SoccerSpecial) {
    setSelectedSpecial(special);
    setSettlementRows(buildSettlementPayload(special));
  }

  async function handleSaveSpecial() {
    if (!specialForm.category_id || !specialForm.start_date || !specialForm.title.trim()) {
      toast.error("Category, start date, and title are required");
      return;
    }

    if (specialForm.markets.some((market) => !market.name.trim() || !market.odds.trim())) {
      toast.error("Each market row needs both a name and odds");
      return;
    }

    setSavingSpecial(true);
    try {
      await saveSoccerSpecial(specialForm);
      toast.success("Soccer special saved");
      await loadCategories();
      resetSpecialForm(specialForm.category_id);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save soccer special");
    } finally {
      setSavingSpecial(false);
    }
  }

  async function handleDeleteSpecial(specialId: string) {
    if (!window.confirm("You will not be able to recover this item")) return;

    try {
      await deleteSoccerSpecial(specialId);
      toast.success("Soccer special removed");
      await loadCategories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete soccer special");
    }
  }

  async function handleSaveCategory() {
    if (!categoryForm.category_name.trim()) {
      toast.error("Category name is required");
      return;
    }

    setSavingCategory(true);
    try {
      await saveSoccerSpecialCategory({
        category_name: categoryForm.category_name.trim(),
        id: categoryForm.id,
        sport: "",
      });
      toast.success("Soccer special category saved");
      setCategoryForm({ category_name: "", id: "" });
      await loadCategories();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to save soccer special category"
      );
    } finally {
      setSavingCategory(false);
    }
  }

  async function handleDeleteCategory(categoryId: string) {
    if (!window.confirm("You will not be able to recover this item")) return;

    try {
      await deleteSoccerSpecialCategory(categoryId);
      toast.success("Soccer special category removed");
      setCategoryForm({ category_name: "", id: "" });
      await loadCategories();
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Unable to delete soccer special category"
      );
    }
  }

  async function handleSettleSpecial() {
    if (!selectedSpecial) return;

    setSettling(true);
    try {
      await settleSoccerSpecial(selectedSpecial.eventId, settlementRows);
      toast.success(`Bet settlement for ${selectedSpecial.name} has been processed`);
      setSelectedSpecial(null);
      setSettlementRows([]);
      await loadCategories();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to settle soccer special");
    } finally {
      setSettling(false);
    }
  }

  return (
    <>
      {loading ? (
        <div className="flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-5 py-12 text-sm text-gray-500 shadow-sm dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400">
          <RefreshCw className="h-4 w-4 animate-spin" />
          Loading soccer specials...
        </div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(360px,0.95fr)]">
          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Specials List
              </h2>
            </div>
            <div className="space-y-5 p-5">
              <select
                value={selectedCategoryId}
                onChange={(event) => {
                  setSelectedCategoryId(event.target.value);
                  setSpecialForm((current) => ({
                    ...current,
                    category_id: current.id ? current.category_id : event.target.value,
                  }));
                }}
                className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
              >
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>

              <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                {filteredSpecials.map((special) => (
                  <div
                    key={special.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                        {trimName(special.name)}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        {special.startDate}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                      <button
                        type="button"
                        onClick={() => openSettlementModal(special)}
                        className="font-medium text-brand-600 dark:text-brand-400"
                      >
                        Settle Market
                      </button>
                      <button
                        type="button"
                        onClick={() => startEditSpecial(special)}
                        className="font-medium text-gray-700 dark:text-gray-300"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteSpecial(special.id)}
                        className="font-medium text-red-600 dark:text-red-300"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                ))}
                {!filteredSpecials.length ? (
                  <div className="p-6 text-center text-sm text-gray-500 dark:text-gray-400">
                    No record found
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section className="space-y-6">
            <div className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                  Add/Edit Soccer Specials
                </h2>
              </div>
              <div className="space-y-4 p-5">
                <select
                  value={specialForm.category_id}
                  onChange={(event) =>
                    setSpecialForm((current) => ({
                      ...current,
                      category_id: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                >
                  <option value="">Select Category</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>

                <input
                  type="datetime-local"
                  value={specialForm.start_date.replace(" ", "T").slice(0, 16)}
                  onChange={(event) =>
                    setSpecialForm((current) => ({
                      ...current,
                      start_date: event.target.value.replace("T", " "),
                    }))
                  }
                  className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                />

                <input
                  value={specialForm.title}
                  onChange={(event) =>
                    setSpecialForm((current) => ({
                      ...current,
                      title: event.target.value,
                    }))
                  }
                  placeholder="Title"
                  className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                />

                <textarea
                  value={specialForm.description}
                  onChange={(event) =>
                    setSpecialForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  rows={4}
                  placeholder="Enter description for this special offer"
                  className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                />

                <select
                  value={specialForm.status}
                  onChange={(event) =>
                    setSpecialForm((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                  className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                >
                  <option value="1">Active</option>
                  <option value="0">Deactivate</option>
                </select>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
                      Markets
                    </h3>
                    <button
                      type="button"
                      onClick={() =>
                        setSpecialForm((current) => ({
                          ...current,
                          markets: [...current.markets, { name: "", odds: "" }],
                        }))
                      }
                      className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 dark:text-brand-400"
                    >
                      <Plus className="h-4 w-4" />
                      Add More
                    </button>
                  </div>
                  {specialForm.markets.map((market, index) => (
                    <div
                      key={`${market.id ?? "new"}-${index}`}
                      className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_auto]"
                    >
                      <input
                        value={market.name}
                        onChange={(event) =>
                          setSpecialForm((current) => ({
                            ...current,
                            markets: current.markets.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, name: event.target.value }
                                : item
                            ),
                          }))
                        }
                        placeholder="Name"
                        className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                      />
                      <input
                        value={market.odds}
                        onChange={(event) =>
                          setSpecialForm((current) => ({
                            ...current,
                            markets: current.markets.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, odds: event.target.value }
                                : item
                            ),
                          }))
                        }
                        placeholder="Odds"
                        className="h-10 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setSpecialForm((current) => ({
                            ...current,
                            markets:
                              current.markets.length === 1
                                ? current.markets
                                : current.markets.filter((_, itemIndex) => itemIndex !== index),
                          }))
                        }
                        className="inline-flex h-10 items-center justify-center rounded-md border border-gray-300 px-3 text-red-600 dark:border-gray-700 dark:text-red-300"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="flex gap-3">
                  <Button type="button" onClick={() => void handleSaveSpecial()} disabled={savingSpecial}>
                    {savingSpecial ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => resetSpecialForm()}
                  >
                    Reset
                  </Button>
                </div>
              </div>
            </div>

            <div className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
              <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
                <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                  Add/Edit Soccer Special Cat
                </h2>
              </div>
              <div className="space-y-4 p-5">
                <div className="flex gap-3">
                  <input
                    value={categoryForm.category_name}
                    onChange={(event) =>
                      setCategoryForm((current) => ({
                        ...current,
                        category_name: event.target.value,
                      }))
                    }
                    placeholder="Name"
                    className="h-10 flex-1 rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900"
                  />
                  <Button type="button" onClick={() => void handleSaveCategory()} disabled={savingCategory}>
                    {savingCategory ? "Saving..." : "Save"}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setCategoryForm({ category_name: "", id: "" })}
                  >
                    Reset
                  </Button>
                </div>

                <div className="divide-y divide-gray-100 rounded-lg border border-gray-200 dark:divide-gray-800 dark:border-gray-800">
                  {categories.map((category) => (
                    <div
                      key={category.id}
                      className="flex items-center justify-between gap-3 p-4"
                    >
                      <span className="text-sm text-gray-800 dark:text-gray-200">
                        {category.name}
                      </span>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setCategoryForm({
                              category_name: category.name,
                              id: category.id,
                            })
                          }
                          className="rounded-md border border-gray-300 px-3 py-1.5 text-sm dark:border-gray-700"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteCategory(category.id)}
                          className="rounded-md border border-red-300 px-3 py-1.5 text-sm text-red-600 dark:border-red-900/60 dark:text-red-300"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {selectedSpecial ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-2xl rounded-lg bg-white shadow-xl dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                {selectedSpecial.name}
              </h2>
            </div>
            <div className="p-5">
              <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                <thead>
                  <tr>
                    {["Name", "Odds", "Result"].map((head) => (
                      <th
                        key={head}
                        className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                      >
                        {head}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {settlementRows.map((market, index) => (
                    <tr key={`${market.odd_id}-${index}`}>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {market.odd_name}
                      </td>
                      <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                        {market.odds}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={market.result}
                          onChange={(event) =>
                            setSettlementRows((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index
                                  ? {
                                      ...item,
                                      result: event.target.value as "1" | "2" | "3",
                                    }
                                  : item
                              )
                            )
                          }
                          className="h-9 rounded-md border border-gray-300 px-2 text-sm dark:border-gray-700 dark:bg-gray-900"
                        >
                          <option value="1">Won</option>
                          <option value="2">Lost</option>
                          <option value="3">Void</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setSelectedSpecial(null);
                    setSettlementRows([]);
                  }}
                >
                  Cancel
                </Button>
                <Button type="button" onClick={() => void handleSettleSpecial()} disabled={settling}>
                  {settling ? "Settling..." : "Settle Bets"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
