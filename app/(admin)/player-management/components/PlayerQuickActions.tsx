"use client";

import { useEffect, useMemo, useState } from "react";
import { MoreHorizontal } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import { Dropdown } from "@/components/ui/dropdown/Dropdown";
import { DropdownItem } from "@/components/ui/dropdown/DropdownItem";
import { Modal, ModalBody, ModalFooter, ModalHeader } from "@/components/ui/modal";
import {
  fetchCountries,
  fetchStates,
  updatePlayerReportStatus,
  verifyPlayerReportAccount,
  type CountryOption,
  type StateOption,
} from "@/app/(admin)/player-management/reportsApi";
import { changeAdminUserPassword } from "@/app/(admin)/user-management/api";
import {
  awardPlayerBonus,
  fetchPlayerBonusOptions,
  fetchPlayerEditForm,
  submitPlayerFundsTransfer,
  updatePlayerEditForm,
  type PlayerBonusOption,
  type PlayerEditForm,
  type PlayerQuickActionTarget,
} from "@/app/(admin)/player-management/playerQuickActionsApi";

type ModalType = null | "password" | "deposit" | "withdrawal" | "bonus" | "edit";

type PlayerQuickActionsProps = {
  player: PlayerQuickActionTarget;
  onRefresh: () => Promise<void> | void;
  disabled?: boolean;
  hideViewAction?: boolean;
};

const defaultEditForm: PlayerEditForm = {
  country: "",
  state: "",
  language: "EN",
  currency: "NGN",
  firstName: "",
  lastName: "",
  dateOfBirth: "",
  address: "",
  phoneNumber: "",
  username: "",
  email: "",
};

export function PlayerQuickActions({
  player,
  onRefresh,
  disabled = false,
  hideViewAction = false,
}: PlayerQuickActionsProps) {
  const [open, setOpen] = useState(false);
  const [modal, setModal] = useState<ModalType>(null);
  const [submitting, setSubmitting] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    password: "",
    conf_password: "",
  });
  const [transferForm, setTransferForm] = useState({
    amount: "",
    description: "",
  });
  const [bonuses, setBonuses] = useState<PlayerBonusOption[]>([]);
  const [selectedBonusId, setSelectedBonusId] = useState("");
  const [bonusesLoading, setBonusesLoading] = useState(false);
  const [editForm, setEditForm] = useState<PlayerEditForm>(defaultEditForm);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [editLoading, setEditLoading] = useState(false);

  const selectedBonus = useMemo(
    () => bonuses.find((bonus) => bonus.id === selectedBonusId) ?? null,
    [bonuses, selectedBonusId]
  );

  useEffect(() => {
    if (modal !== "bonus") return;
    if (bonuses.length) return;

    let cancelled = false;

    async function loadBonuses() {
      setBonusesLoading(true);
      try {
        const rows = await fetchPlayerBonusOptions();
        if (!cancelled) {
          setBonuses(rows);
          setSelectedBonusId((current) => current || rows[0]?.id || "");
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to fetch bonuses");
        }
      } finally {
        if (!cancelled) {
          setBonusesLoading(false);
        }
      }
    }

    void loadBonuses();

    return () => {
      cancelled = true;
    };
  }, [bonuses.length, modal]);

  useEffect(() => {
    if (modal !== "bonus") return;
    if (!bonuses.length || selectedBonusId) return;
    setSelectedBonusId(bonuses[0]?.id || "");
  }, [bonuses, modal, selectedBonusId]);

  useEffect(() => {
    if (modal !== "edit") return;

    let cancelled = false;

    async function loadEditForm() {
      setEditLoading(true);

      try {
        const [playerForm, countryRows] = await Promise.all([
          fetchPlayerEditForm(player.id),
          fetchCountries(),
        ]);

        if (cancelled) return;

        setEditForm(playerForm);
        setCountries(countryRows);

        const matchingCountry = countryRows.find((country) => country.name === playerForm.country);
        if (matchingCountry) {
          const stateRows = await fetchStates(matchingCountry.id);
          if (!cancelled) {
            setStates(stateRows);
          }
        } else if (!cancelled) {
          setStates([]);
        }
      } catch (error) {
        if (!cancelled) {
          toast.error(error instanceof Error ? error.message : "Unable to load player details");
        }
      } finally {
        if (!cancelled) {
          setEditLoading(false);
        }
      }
    }

    void loadEditForm();

    return () => {
      cancelled = true;
    };
  }, [modal, player.id]);

  async function refreshAndClose(successMessage: string) {
    await onRefresh();
    closeModal();
    toast.success(successMessage);
  }

  function closeModal() {
    setModal(null);
    setPasswordForm({ password: "", conf_password: "" });
    setTransferForm({ amount: "", description: "" });
    setSelectedBonusId("");
    setEditForm(defaultEditForm);
    setStates([]);
  }

  async function handleVerify() {
    const confirmed = window.confirm("Are you sure you want to verify this account?");
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await verifyPlayerReportAccount(player.id);
      await refreshAndClose("Account verified");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to verify account");
    } finally {
      setSubmitting(false);
      setOpen(false);
    }
  }

  async function handleStatusChange(status: number, label: string) {
    const confirmed = window.confirm(`Are you sure you want to ${label.toLowerCase()} this account?`);
    if (!confirmed) return;

    setSubmitting(true);
    try {
      await updatePlayerReportStatus(player.id, status);
      await refreshAndClose("Player status updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update player status");
    } finally {
      setSubmitting(false);
      setOpen(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordForm.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    if (passwordForm.password !== passwordForm.conf_password) {
      toast.error("Passwords do not match");
      return;
    }

    setSubmitting(true);
    try {
      await changeAdminUserPassword({
        userId: player.id,
        username: player.username,
        password: passwordForm.password,
        conf_password: passwordForm.conf_password,
      });
      closeModal();
      toast.success("Password has been changed");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to change password");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleTransferSubmit(
    event: React.FormEvent<HTMLFormElement>,
    action: "deposit" | "withdraw"
  ) {
    event.preventDefault();
    const amount = Number(transferForm.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      toast.error("Please enter a valid amount");
      return;
    }

    setSubmitting(true);
    try {
      await submitPlayerFundsTransfer(player, action, transferForm.amount, transferForm.description);
      await refreshAndClose("Transaction was successful");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Transaction failed");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleBonusSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBonus) {
      toast.error("Select a bonus");
      return;
    }

    setSubmitting(true);
    try {
      await awardPlayerBonus(player, selectedBonus);
      closeModal();
      toast.success("Bonus has been granted to player");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to grant bonus");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEditSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editForm.username.trim()) {
      toast.error("Username is required");
      return;
    }

    setSubmitting(true);
    try {
      await updatePlayerEditForm(player.id, editForm);
      await refreshAndClose("Player details updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update player");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCountryChange(countryName: string) {
    setEditForm((current) => ({
      ...current,
      country: countryName,
      state: "",
    }));

    const matchingCountry = countries.find((country) => country.name === countryName);
    if (!matchingCountry) {
      setStates([]);
      return;
    }

    try {
      setStates(await fetchStates(matchingCountry.id));
    } catch (error) {
      setStates([]);
      toast.error(error instanceof Error ? error.message : "Unable to load states");
    }
  }

  return (
    <>
      <div className="relative">
        <Button
          className="dropdown-toggle"
          variant="outline"
          size="sm"
          disabled={disabled || submitting}
          onClick={() => setOpen((current) => !current)}
        >
          <MoreHorizontal className="h-4 w-4" />
        </Button>
        <Dropdown isOpen={open} onClose={() => setOpen(false)} className="w-56">
          <div className="py-2">
            {!hideViewAction ? (
              <DropdownItem
                tag="a"
                href={`/player-management/player-info/${encodeURIComponent(player.id)}`}
                onItemClick={() => setOpen(false)}
              >
                View Player
              </DropdownItem>
            ) : null}
            <DropdownItem
              onClick={() => {
                setOpen(false);
                setModal("password");
              }}
            >
              Change Password
            </DropdownItem>
            <DropdownItem
              onClick={() => {
                setOpen(false);
                setModal("deposit");
              }}
            >
              Manual Deposit
            </DropdownItem>
            <DropdownItem
              onClick={() => {
                setOpen(false);
                setModal("withdrawal");
              }}
            >
              Manual Withdrawal
            </DropdownItem>
            <DropdownItem
              onClick={() => {
                setOpen(false);
                setModal("edit");
              }}
            >
              Edit Information
            </DropdownItem>
            {player.statusCode !== 1 ? (
              <DropdownItem
                onClick={() => {
                  void handleStatusChange(1, "Activate");
                }}
              >
                Activate Account
              </DropdownItem>
            ) : null}
            {!player.verified ? (
              <DropdownItem
                onClick={() => {
                  void handleVerify();
                }}
              >
                Verify Account
              </DropdownItem>
            ) : null}
            {player.statusCode === 1 ? (
              <DropdownItem
                onClick={() => {
                  void handleStatusChange(3, "Freeze");
                }}
              >
                Freeze Account
              </DropdownItem>
            ) : null}
            <DropdownItem
              onClick={() => {
                setOpen(false);
                setModal("bonus");
              }}
            >
              Give Bonus
            </DropdownItem>
            {player.statusCode === 1 ? (
              <DropdownItem
                onClick={() => {
                  void handleStatusChange(4, "Terminate");
                }}
              >
                Terminate Account
              </DropdownItem>
            ) : null}
          </div>
        </Dropdown>
      </div>

      <Modal isOpen={modal === "password"} onClose={closeModal} size="md">
        <form onSubmit={handlePasswordSubmit}>
          <ModalHeader>Change Password</ModalHeader>
          <ModalBody className="space-y-4">
            <TextField
              label="New Password"
              type="password"
              value={passwordForm.password}
              onChange={(value) => setPasswordForm((current) => ({ ...current, password: value }))}
            />
            <TextField
              label="Confirm Password"
              type="password"
              value={passwordForm.conf_password}
              onChange={(value) =>
                setPasswordForm((current) => ({ ...current, conf_password: value }))
              }
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Changing..." : "Change Password"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal isOpen={modal === "deposit"} onClose={closeModal} size="md">
        <form onSubmit={(event) => void handleTransferSubmit(event, "deposit")}>
          <ModalHeader>Manual Deposit</ModalHeader>
          <ModalBody className="space-y-4">
            <TextField
              label="Deposit Amount"
              type="number"
              value={transferForm.amount}
              onChange={(value) => setTransferForm((current) => ({ ...current, amount: value }))}
            />
            <TextField
              label="Note"
              value={transferForm.description}
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, description: value }))
              }
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Deposit"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal isOpen={modal === "withdrawal"} onClose={closeModal} size="md">
        <form onSubmit={(event) => void handleTransferSubmit(event, "withdraw")}>
          <ModalHeader>Manual Withdrawal</ModalHeader>
          <ModalBody className="space-y-4">
            <TextField
              label="Withdrawal Amount"
              type="number"
              value={transferForm.amount}
              onChange={(value) => setTransferForm((current) => ({ ...current, amount: value }))}
            />
            <TextField
              label="Note"
              value={transferForm.description}
              onChange={(value) =>
                setTransferForm((current) => ({ ...current, description: value }))
              }
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Submitting..." : "Withdraw"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal isOpen={modal === "bonus"} onClose={closeModal} size="md">
        <form onSubmit={handleBonusSubmit}>
          <ModalHeader>Give Bonus</ModalHeader>
          <ModalBody className="space-y-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Bonus
              <select
                value={selectedBonusId}
                disabled={bonusesLoading || !bonuses.length}
                onChange={(event) => setSelectedBonusId(event.target.value)}
                className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
              >
                <option value="">
                  {bonusesLoading ? "Loading bonuses..." : "Select a bonus"}
                </option>
                {bonuses.map((bonus) => (
                  <option key={bonus.id} value={bonus.id}>
                    {bonus.name}
                  </option>
                ))}
              </select>
            </label>
            <TextField
              label="Amount"
              value={selectedBonus ? String(selectedBonus.amount) : ""}
              onChange={() => undefined}
              readOnly
            />
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || !selectedBonus}>
              {submitting ? "Submitting..." : "Submit"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>

      <Modal isOpen={modal === "edit"} onClose={closeModal} size="2xl">
        <form onSubmit={handleEditSubmit}>
          <ModalHeader>Edit Details</ModalHeader>
          <ModalBody className="space-y-6">
            {editLoading ? (
              <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">
                Loading player details...
              </div>
            ) : (
              <div className="grid gap-6 xl:grid-cols-2">
                <div className="space-y-4">
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Country
                    <select
                      value={editForm.country}
                      onChange={(event) => void handleCountryChange(event.target.value)}
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    >
                      <option value="">Select country</option>
                      {countries.map((country) => (
                        <option key={country.id} value={country.name}>
                          {country.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    State
                    <select
                      value={editForm.state}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, state: event.target.value }))
                      }
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    >
                      <option value="">Select state</option>
                      {states.map((state) => (
                        <option key={state.id} value={state.name}>
                          {state.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Language
                    <select
                      value={editForm.language}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, language: event.target.value }))
                      }
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    >
                      <option value="EN">English</option>
                      <option value="FR">French</option>
                    </select>
                  </label>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                    Currency
                    <select
                      value={editForm.currency}
                      onChange={(event) =>
                        setEditForm((current) => ({ ...current, currency: event.target.value }))
                      }
                      className="mt-2 h-10 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    >
                      <option value="NGN">NGN</option>
                    </select>
                  </label>
                  <TextField
                    label="Name"
                    value={editForm.firstName}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, firstName: value }))
                    }
                  />
                  <TextField
                    label="Surname"
                    value={editForm.lastName}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, lastName: value }))
                    }
                  />
                  <TextField
                    label="Date of Birth"
                    value={editForm.dateOfBirth}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, dateOfBirth: value }))
                    }
                  />
                </div>
                <div className="space-y-4">
                  <TextField
                    label="Address"
                    value={editForm.address}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, address: value }))
                    }
                  />
                  <TextField
                    label="Phone Number"
                    value={editForm.phoneNumber}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, phoneNumber: value }))
                    }
                  />
                  <TextField
                    label="Username"
                    value={editForm.username}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, username: value }))
                    }
                  />
                  <TextField
                    label="Email"
                    type="email"
                    value={editForm.email}
                    onChange={(value) =>
                      setEditForm((current) => ({ ...current, email: value }))
                    }
                  />
                </div>
              </div>
            )}
          </ModalBody>
          <ModalFooter>
            <Button variant="outline" onClick={closeModal}>
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || editLoading}>
              {submitting ? "Submitting..." : "Submit"}
            </Button>
          </ModalFooter>
        </form>
      </Modal>
    </>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
  readOnly = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  readOnly?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <input
        type={type}
        value={value}
        readOnly={readOnly}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 read-only:bg-gray-50 read-only:text-gray-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90 dark:read-only:bg-gray-950"
      />
    </label>
  );
}
