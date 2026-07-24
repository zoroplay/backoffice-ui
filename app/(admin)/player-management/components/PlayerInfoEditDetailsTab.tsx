"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";
import {
  fetchCountries,
  fetchStates,
  type CountryOption,
  type StateOption,
} from "@/app/(admin)/player-management/reportsApi";
import {
  fetchPlayerEditForm,
  updatePlayerEditForm,
  type PlayerEditForm,
} from "@/app/(admin)/player-management/playerQuickActionsApi";

const defaultForm: PlayerEditForm = {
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

export function PlayerInfoEditDetailsTab({
  playerId,
  onSaved,
}: {
  playerId: string;
  onSaved: () => Promise<void> | void;
}) {
  const [form, setForm] = useState<PlayerEditForm>(defaultForm);
  const [countries, setCountries] = useState<CountryOption[]>([]);
  const [states, setStates] = useState<StateOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadForm = useCallback(async () => {
    setLoading(true);
    try {
      const [playerForm, countryRows] = await Promise.all([
        fetchPlayerEditForm(playerId),
        fetchCountries(),
      ]);
      setForm(playerForm);
      setCountries(countryRows);

      const country = countryRows.find((item) => item.name === playerForm.country);
      if (country) {
        setStates(await fetchStates(country.id));
      } else {
        setStates([]);
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load player details");
      setForm(defaultForm);
      setStates([]);
    } finally {
      setLoading(false);
    }
  }, [playerId]);

  useEffect(() => {
    void loadForm();
  }, [loadForm]);

  async function handleCountryChange(countryName: string) {
    setForm((current) => ({
      ...current,
      country: countryName,
      state: "",
    }));

    const country = countries.find((item) => item.name === countryName);
    if (!country) {
      setStates([]);
      return;
    }

    try {
      setStates(await fetchStates(country.id));
    } catch (error) {
      setStates([]);
      toast.error(error instanceof Error ? error.message : "Unable to load states");
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form.username.trim()) {
      toast.error("Username is required");
      return;
    }

    setSaving(true);
    try {
      await updatePlayerEditForm(playerId, form);
      toast.success("Player details updated");
      await onSaved();
      await loadForm();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to update player");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-950">
      {loading ? (
        <div className="py-10 text-center text-sm text-gray-500 dark:text-gray-400">
          Loading player details...
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-6">
          <div className="grid gap-6 xl:grid-cols-2">
            <div className="space-y-4">
              <SelectField label="Country" value={form.country} onChange={handleCountryChange}>
                <option value="">Select country</option>
                {countries.map((country) => (
                  <option key={country.id} value={country.name}>
                    {country.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="State"
                value={form.state}
                onChange={(value) => setForm((current) => ({ ...current, state: value }))}
              >
                <option value="">Select state</option>
                {states.map((state) => (
                  <option key={state.id} value={state.name}>
                    {state.name}
                  </option>
                ))}
              </SelectField>
              <SelectField
                label="Language"
                value={form.language}
                onChange={(value) => setForm((current) => ({ ...current, language: value }))}
              >
                <option value="EN">English</option>
                <option value="FR">French</option>
              </SelectField>
              <SelectField
                label="Currency"
                value={form.currency}
                onChange={(value) => setForm((current) => ({ ...current, currency: value }))}
              >
                <option value="NGN">NGN</option>
              </SelectField>
              <TextField
                label="Name"
                value={form.firstName}
                onChange={(value) => setForm((current) => ({ ...current, firstName: value }))}
              />
              <TextField
                label="Surname"
                value={form.lastName}
                onChange={(value) => setForm((current) => ({ ...current, lastName: value }))}
              />
              <TextField
                label="Date of Birth"
                value={form.dateOfBirth}
                onChange={(value) => setForm((current) => ({ ...current, dateOfBirth: value }))}
              />
            </div>

            <div className="space-y-4">
              <TextField
                label="Address"
                value={form.address}
                onChange={(value) => setForm((current) => ({ ...current, address: value }))}
              />
              <TextField
                label="Phone Number"
                value={form.phoneNumber}
                onChange={(value) => setForm((current) => ({ ...current, phoneNumber: value }))}
              />
              <TextField
                label="Username"
                value={form.username}
                onChange={(value) => setForm((current) => ({ ...current, username: value }))}
              />
              <TextField
                label="Email"
                type="email"
                value={form.email}
                onChange={(value) => setForm((current) => ({ ...current, email: value }))}
              />
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? "Submitting..." : "Submit"}
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <input
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

function SelectField({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      >
        {children}
      </select>
    </label>
  );
}
