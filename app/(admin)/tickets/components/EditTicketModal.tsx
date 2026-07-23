"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import { POSTREQUEST } from "@/utils/base_request";

type TicketEditSeed = {
  id: string;
  stake?: number | string;
  totalOdd?: string;
  odds?: number | string;
  bonus?: number | string;
  possibleWin?: number | string;
  winnings?: number | string;
  pot_winnings?: number | string;
};

type TicketEditForm = {
  total_stake: string;
  total_odds: string;
  bonus: string;
  pot_winnings: string;
  winnings: string;
  id: string;
};

type EditTicketModalProps = {
  ticket: TicketEditSeed | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
};

function numericString(value: unknown, fallback = "0") {
  if (value === null || value === undefined || value === "") return fallback;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? String(parsed) : fallback;
}

function seedToForm(ticket: TicketEditSeed | null): TicketEditForm {
  if (!ticket) {
    return {
      total_stake: "",
      total_odds: "",
      bonus: "0",
      pot_winnings: "",
      winnings: "",
      id: "",
    };
  }

  const totalStake = numericString(ticket.stake, "");
  const totalOdds = numericString(ticket.totalOdd ?? ticket.odds, "");
  const bonus = numericString(ticket.bonus, "0");
  const winnings = numericString(ticket.possibleWin ?? ticket.winnings, "0");
  const potWinnings = numericString(ticket.possibleWin ?? ticket.pot_winnings, winnings);

  return {
    total_stake: totalStake,
    total_odds: totalOdds,
    bonus,
    pot_winnings: potWinnings,
    winnings,
    id: String(ticket.id ?? ""),
  };
}

function recalculate(form: TicketEditForm): TicketEditForm {
  const stake = Number(form.total_stake);
  const odds = Number(form.total_odds);
  const bonus = Number(form.bonus);

  if (!Number.isFinite(stake) || !Number.isFinite(odds) || !Number.isFinite(bonus)) {
    return form;
  }

  const winnings = stake * odds + bonus;
  return {
    ...form,
    pot_winnings: winnings.toFixed(2),
    winnings: winnings.toFixed(2),
  };
}

export default function EditTicketModal({
  ticket,
  onClose,
  onSaved,
}: EditTicketModalProps) {
  const [form, setForm] = useState<TicketEditForm>(() => seedToForm(ticket));
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(seedToForm(ticket));
  }, [ticket]);

  const isOpen = Boolean(ticket);
  const isValid = useMemo(() => {
    return Boolean(
      form.id &&
        form.total_stake.trim() &&
        form.total_odds.trim() &&
        form.bonus.trim() &&
        form.pot_winnings.trim() &&
        form.winnings.trim()
    );
  }, [form]);

  function updateField<K extends keyof TicketEditForm>(key: K, value: TicketEditForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateWinnings() {
    setForm((current) => recalculate(current));
  }

  async function submit() {
    if (!isValid) {
      toast.error("Complete all ticket fields");
      return;
    }

    setSaving(true);
    const response = await POSTREQUEST<any>("api/admin/sport/edit-ticket", form);
    setSaving(false);

    const body = response.data ?? {};
    if (!response.ok || body.success === false) {
      toast.error(response.error || body.message || "Something went wrong");
      return;
    }

    toast.success(body.message || "Ticket has been updated");
    await onSaved();
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        if (!saving) onClose();
      }}
      size="md"
      closeOnBackdrop={!saving}
      closeOnEscape={!saving}
    >
      <ModalHeader>Edit Ticket</ModalHeader>
      <ModalBody className="space-y-4">
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Stake</span>
          <input
            value={form.total_stake}
            onChange={(event) => updateField("total_stake", event.target.value)}
            onBlur={updateWinnings}
            className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Total Odds</span>
          <input
            value={form.total_odds}
            onChange={(event) => updateField("total_odds", event.target.value)}
            onBlur={updateWinnings}
            className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Bonus</span>
          <input
            value={form.bonus}
            onChange={(event) => updateField("bonus", event.target.value)}
            onBlur={updateWinnings}
            className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Potential Winnings</span>
          <input
            value={form.pot_winnings}
            onChange={(event) => updateField("pot_winnings", event.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
        <label className="block">
          <span className="text-sm font-medium text-gray-700 dark:text-gray-300">Amount Won</span>
          <input
            value={form.winnings}
            onChange={(event) => updateField("winnings", event.target.value)}
            className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
          />
        </label>
      </ModalBody>
      <ModalFooter>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Close
        </Button>
        <Button onClick={() => void submit()} disabled={saving || !isValid}>
          {saving ? "Please wait..." : "Save"}
        </Button>
      </ModalFooter>
    </Modal>
  );
}
