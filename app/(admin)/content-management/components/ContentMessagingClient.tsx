"use client";

import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from "react";
import { Edit2, Eye, EyeOff, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { toast } from "sonner";

import Button from "@/components/ui/button/Button";

import {
  deleteMessage,
  deleteSmsSetting,
  fetchMessage,
  fetchMessages,
  fetchMessageSegments,
  fetchSmsSettings,
  saveMessage,
  saveSmsSetting,
  uploadMessageImage,
  type CmsMessage,
  type MessageSegment,
  type SmsSetting,
} from "../messaging/api";

type MessageFormState = {
  title: string;
  segmentId: string;
  imageUrl: string;
  content: string;
};

type SmsFormState = {
  displayName: string;
  gatewayName: string;
  senderId: string;
  username: string;
  apiKey: string;
  password: string;
  status: boolean;
};

const blankMessageForm = (): MessageFormState => ({
  title: "",
  segmentId: "",
  imageUrl: "",
  content: "",
});

const blankSmsForm = (): SmsFormState => ({
  displayName: "",
  gatewayName: "",
  senderId: "",
  username: "",
  apiKey: "",
  password: "",
  status: false,
});

function maskSecret(value: string) {
  if (!value || value.length < 8) return "********";
  return `${value.slice(0, 4)}********${value.slice(-4)}`;
}

export default function ContentMessagingClient() {
  const [activeTab, setActiveTab] = useState<"messages" | "sms">("messages");

  const [messages, setMessages] = useState<CmsMessage[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(true);
  const [segments, setSegments] = useState<MessageSegment[]>([]);
  const [segmentsLoading, setSegmentsLoading] = useState(false);
  const [messageModalOpen, setMessageModalOpen] = useState(false);
  const [messageSubmitting, setMessageSubmitting] = useState(false);
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [messageForm, setMessageForm] = useState<MessageFormState>(blankMessageForm);
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const imageRef = useRef<HTMLInputElement | null>(null);

  const [smsSettings, setSmsSettings] = useState<SmsSetting[]>([]);
  const [smsLoading, setSmsLoading] = useState(true);
  const [smsModalOpen, setSmsModalOpen] = useState(false);
  const [smsSubmitting, setSmsSubmitting] = useState(false);
  const [editingSmsId, setEditingSmsId] = useState<string | null>(null);
  const [smsForm, setSmsForm] = useState<SmsFormState>(blankSmsForm);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    void Promise.all([loadMessages(), loadSegments(), loadSmsSettings()]);
  }, []);

  async function loadMessages() {
    setMessagesLoading(true);
    try {
      setMessages(await fetchMessages());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load messages");
      setMessages([]);
    } finally {
      setMessagesLoading(false);
    }
  }

  async function loadSegments() {
    setSegmentsLoading(true);
    try {
      setSegments(await fetchMessageSegments());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load segments");
      setSegments([]);
    } finally {
      setSegmentsLoading(false);
    }
  }

  async function loadSmsSettings() {
    setSmsLoading(true);
    try {
      setSmsSettings(await fetchSmsSettings());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load SMS settings");
      setSmsSettings([]);
    } finally {
      setSmsLoading(false);
    }
  }

  function openAddMessage() {
    setEditingMessageId(null);
    setSelectedImageFile(null);
    setMessageForm(blankMessageForm());
    if (imageRef.current) imageRef.current.value = "";
    setMessageModalOpen(true);
  }

  async function openEditMessage(message: CmsMessage) {
    try {
      const detail = message.id ? await fetchMessage(message.id) : message;
      setEditingMessageId(detail.id || message.id);
      setSelectedImageFile(null);
      setMessageForm({
        title: detail.title || message.title,
        segmentId: resolveSegmentId(detail.segmentId || detail.segment, segments),
        imageUrl: detail.imageUrl || message.imageUrl,
        content: detail.content || message.content,
      });
      if (imageRef.current) imageRef.current.value = "";
      setMessageModalOpen(true);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to load message");
    }
  }

  async function handleSaveMessage() {
    if (
      !messageForm.title.trim() ||
      !messageForm.segmentId ||
      !messageForm.imageUrl ||
      !messageForm.content.trim()
    ) {
      toast.error("All fields are required");
      return;
    }

    setMessageSubmitting(true);
    try {
      let imageUrl = messageForm.imageUrl;
      if (selectedImageFile) {
        imageUrl = await uploadMessageImage(selectedImageFile);
      }

      const segment = segments.find((item) => item.id === messageForm.segmentId);
      await saveMessage({
        id: editingMessageId ?? undefined,
        title: messageForm.title.trim(),
        segmentId: messageForm.segmentId,
        segment: segment?.name || messageForm.segmentId,
        content: messageForm.content.trim(),
        imageUrl,
      });

      toast.success(
        editingMessageId ? "Message updated successfully" : "Message added successfully"
      );
      setMessageModalOpen(false);
      setEditingMessageId(null);
      setSelectedImageFile(null);
      setMessageForm(blankMessageForm());
      await loadMessages();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save message");
    } finally {
      setMessageSubmitting(false);
    }
  }

  async function handleDeleteMessage(message: CmsMessage) {
    if (!window.confirm("You will not be able to recover this message")) return;

    try {
      await deleteMessage(message.id);
      toast.success("Message deleted");
      await loadMessages();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete message");
    }
  }

  function handleImageChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toast.error("Please select a valid image file");
      return;
    }

    setSelectedImageFile(file);
    const reader = new FileReader();
    reader.onload = () => {
      setMessageForm((current) => ({
        ...current,
        imageUrl: String(reader.result ?? ""),
      }));
    };
    reader.readAsDataURL(file);
  }

  function openAddSms() {
    setEditingSmsId(null);
    setSmsForm(blankSmsForm());
    setShowApiKey(false);
    setShowPassword(false);
    setSmsModalOpen(true);
  }

  function openEditSms(setting: SmsSetting) {
    setEditingSmsId(setting.id);
    setSmsForm({
      displayName: setting.displayName,
      gatewayName: setting.gatewayName,
      senderId: setting.senderId,
      username: setting.username,
      apiKey: setting.apiKey,
      password: setting.password,
      status: setting.status,
    });
    setShowApiKey(false);
    setShowPassword(false);
    setSmsModalOpen(true);
  }

  async function handleSaveSms() {
    if (
      !smsForm.displayName.trim() ||
      !smsForm.gatewayName.trim() ||
      !smsForm.senderId.trim() ||
      !smsForm.username.trim() ||
      !smsForm.apiKey.trim() ||
      !smsForm.password.trim()
    ) {
      toast.error("All fields are required");
      return;
    }

    setSmsSubmitting(true);
    try {
      await saveSmsSetting({
        clientId: Number(process.env.NEXT_PUBLIC_CLIENT_ID ?? 0) || 4,
        displayName: smsForm.displayName.trim(),
        gatewayName: smsForm.gatewayName.trim(),
        senderID: smsForm.senderId.trim(),
        username: smsForm.username.trim(),
        apiKey: smsForm.apiKey.trim(),
        password: smsForm.password.trim(),
        enable: smsForm.status,
        ...(editingSmsId ? { settingsID: editingSmsId } : {}),
      });

      toast.success(
        editingSmsId
          ? "SMS settings updated successfully"
          : "SMS settings added successfully"
      );
      setSmsModalOpen(false);
      setEditingSmsId(null);
      setSmsForm(blankSmsForm());
      await loadSmsSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to save SMS settings");
    } finally {
      setSmsSubmitting(false);
    }
  }

  async function handleDeleteSms(setting: SmsSetting) {
    if (!window.confirm("You will not be able to recover this SMS setting")) return;

    try {
      await deleteSmsSetting(setting.id);
      toast.success("SMS setting deleted");
      await loadSmsSettings();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to delete SMS setting");
    }
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200 dark:border-gray-800">
        <div className="flex gap-2">
          {[
            { value: "messages", label: "Messages" },
            { value: "sms", label: "SMS Settings" },
          ].map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => setActiveTab(tab.value as "messages" | "sms")}
              className={`border-b-2 px-4 py-3 text-sm font-medium ${
                activeTab === tab.value
                  ? "border-brand-500 text-brand-600 dark:text-brand-300"
                  : "border-transparent text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {activeTab === "messages" ? (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openAddMessage}
              className="inline-flex items-center gap-2 rounded-md bg-success-500 px-4 py-2 text-sm font-medium text-white hover:bg-success-600"
            >
              <Plus size={16} />
              Add New Message
            </button>
          </div>

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                Messages
              </h2>
            </div>

            {messagesLoading ? (
              <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-gray-500 dark:text-gray-400">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading messages...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      {["Title", "Segment", "Image", "Content", "Action"].map((head) => (
                        <th
                          key={head}
                          className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                    {messages.map((message) => (
                      <tr key={message.id}>
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                          {message.title}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {message.segment || "-"}
                        </td>
                        <td className="px-4 py-3">
                          {message.imageUrl ? (
                            <img
                              src={message.imageUrl}
                              alt="Message"
                              className="h-14 w-28 rounded object-cover"
                            />
                          ) : (
                            <span className="text-gray-500 dark:text-gray-400">-</span>
                          )}
                        </td>
                        <td className="max-w-sm px-4 py-3 text-gray-700 dark:text-gray-300">
                          {message.content}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <IconButton label="Edit message" onClick={() => void openEditMessage(message)}>
                              <Edit2 size={16} />
                            </IconButton>
                            <IconButton
                              label="Delete message"
                              tone="danger"
                              onClick={() => void handleDeleteMessage(message)}
                            >
                              <Trash2 size={16} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!messages.length ? (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          No messages have been created
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={openAddSms}
              className="inline-flex items-center gap-2 rounded-md bg-success-500 px-4 py-2 text-sm font-medium text-white hover:bg-success-600"
            >
              <Plus size={16} />
              Add SMS Settings
            </button>
          </div>

          <section className="rounded-lg border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="border-b border-gray-200 px-5 py-4 dark:border-gray-800">
              <h2 className="text-base font-semibold text-gray-900 dark:text-white">
                SMS Settings
              </h2>
            </div>

            {smsLoading ? (
              <div className="flex items-center justify-center gap-2 px-5 py-12 text-sm text-gray-500 dark:text-gray-400">
                <RefreshCw className="h-4 w-4 animate-spin" />
                Loading SMS settings...
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
                  <thead className="bg-gray-50 dark:bg-gray-900">
                    <tr>
                      {[
                        "Display Name",
                        "Gateway",
                        "Sender ID",
                        "API Key",
                        "Username",
                        "Password",
                        "Status",
                        "Action",
                      ].map((head) => (
                        <th
                          key={head}
                          className="px-4 py-3 text-left font-semibold text-gray-600 dark:text-gray-300"
                        >
                          {head}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-900">
                    {smsSettings.map((setting) => (
                      <tr key={setting.id}>
                        <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                          {setting.displayName}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {setting.gatewayName}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {setting.senderId}
                        </td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                          {maskSecret(setting.apiKey)}
                        </td>
                        <td className="px-4 py-3 text-gray-700 dark:text-gray-300">
                          {setting.username}
                        </td>
                        <td className="px-4 py-3 text-gray-500 dark:text-gray-400">
                          ********
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              setting.status
                                ? "bg-green-50 text-green-700 dark:bg-green-500/15 dark:text-green-300"
                                : "bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-300"
                            }`}
                          >
                            {setting.status ? "Enabled" : "Disabled"}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex gap-2">
                            <IconButton label="Edit SMS setting" onClick={() => openEditSms(setting)}>
                              <Edit2 size={16} />
                            </IconButton>
                            <IconButton
                              label="Delete SMS setting"
                              tone="danger"
                              onClick={() => void handleDeleteSms(setting)}
                            >
                              <Trash2 size={16} />
                            </IconButton>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!smsSettings.length ? (
                      <tr>
                        <td
                          colSpan={8}
                          className="px-4 py-8 text-center text-sm text-gray-500 dark:text-gray-400"
                        >
                          No SMS settings have been configured
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {messageModalOpen ? (
        <ModalShell
          title={editingMessageId ? "Edit Message" : "Add New Message"}
          onClose={() => {
            setMessageModalOpen(false);
            setEditingMessageId(null);
            setSelectedImageFile(null);
            setMessageForm(blankMessageForm());
          }}
        >
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveMessage();
            }}
          >
            <TextField
              label="Title"
              required
              value={messageForm.title}
              onChange={(value) =>
                setMessageForm((current) => ({ ...current, title: value }))
              }
            />

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Segment <span className="text-red-500">*</span>
              <select
                value={messageForm.segmentId}
                onChange={(event) =>
                  setMessageForm((current) => ({
                    ...current,
                    segmentId: event.target.value,
                  }))
                }
                className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              >
                <option value="">Select a segment</option>
                {segments.map((segment) => (
                  <option key={segment.id} value={segment.id}>
                    {segment.name}
                  </option>
                ))}
              </select>
              {segmentsLoading ? (
                <span className="mt-1 block text-xs text-gray-500 dark:text-gray-400">
                  Loading segments...
                </span>
              ) : null}
            </label>

            <div className="grid gap-4 md:grid-cols-[180px_minmax(0,1fr)]">
              {messageForm.imageUrl ? (
                <img
                  src={messageForm.imageUrl}
                  alt="Message preview"
                  className="h-28 w-full rounded-md object-cover"
                />
              ) : (
                <div className="flex h-28 items-center justify-center rounded-md border border-dashed border-gray-300 text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
                  No image
                </div>
              )}
              <div className="flex flex-col justify-center gap-2">
                <label className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  Select Image
                </label>
                <input
                  ref={imageRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handleImageChange}
                />
                <button
                  type="button"
                  onClick={() => imageRef.current?.click()}
                  className="w-fit rounded-md border border-gray-300 px-4 py-2 text-sm font-medium dark:border-gray-700"
                >
                  Choose File
                </button>
              </div>
            </div>

            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Content <span className="text-red-500">*</span>
              <textarea
                value={messageForm.content}
                onChange={(event) =>
                  setMessageForm((current) => ({
                    ...current,
                    content: event.target.value,
                  }))
                }
                rows={4}
                className="mt-2 w-full rounded-md border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
              />
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setMessageModalOpen(false);
                  setEditingMessageId(null);
                  setSelectedImageFile(null);
                  setMessageForm(blankMessageForm());
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={messageSubmitting}>
                {messageSubmitting
                  ? editingMessageId
                    ? "Updating..."
                    : "Saving..."
                  : editingMessageId
                    ? "Update Message"
                    : "Save Message"}
              </Button>
            </div>
          </form>
        </ModalShell>
      ) : null}

      {smsModalOpen ? (
        <ModalShell
          title={editingSmsId ? "Edit SMS Settings" : "Add SMS Settings"}
          onClose={() => {
            setSmsModalOpen(false);
            setEditingSmsId(null);
            setSmsForm(blankSmsForm());
          }}
        >
          <form
            className="space-y-5"
            onSubmit={(event) => {
              event.preventDefault();
              void handleSaveSms();
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Display Name"
                required
                value={smsForm.displayName}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, displayName: value }))
                }
              />
              <TextField
                label="Gateway Name"
                required
                value={smsForm.gatewayName}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, gatewayName: value }))
                }
              />
              <TextField
                label="Sender ID"
                required
                value={smsForm.senderId}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, senderId: value }))
                }
              />
              <TextField
                label="Username"
                required
                value={smsForm.username}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, username: value }))
                }
              />
              <SecretField
                label="API Key"
                required
                value={smsForm.apiKey}
                visible={showApiKey}
                onToggle={() => setShowApiKey((current) => !current)}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, apiKey: value }))
                }
              />
              <SecretField
                label="Password"
                required
                value={smsForm.password}
                visible={showPassword}
                onToggle={() => setShowPassword((current) => !current)}
                onChange={(value) =>
                  setSmsForm((current) => ({ ...current, password: value }))
                }
              />
            </div>

            <label className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 dark:text-gray-300">
              <input
                type="checkbox"
                checked={smsForm.status}
                onChange={(event) =>
                  setSmsForm((current) => ({
                    ...current,
                    status: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-gray-300 text-brand-500"
              />
              Enable this SMS Gateway
            </label>

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setSmsModalOpen(false);
                  setEditingSmsId(null);
                  setSmsForm(blankSmsForm());
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={smsSubmitting}>
                {smsSubmitting
                  ? editingSmsId
                    ? "Updating..."
                    : "Saving..."
                  : editingSmsId
                    ? "Update SMS Settings"
                    : "Save SMS Settings"}
              </Button>
            </div>
          </form>
        </ModalShell>
      ) : null}
    </div>
  );
}

function resolveSegmentId(value: string, segments: MessageSegment[]) {
  if (!value) return "";

  const byId = segments.find((segment) => segment.id === value);
  if (byId) return byId.id;

  const lower = value.toLowerCase();
  const byName = segments.find((segment) => segment.name.toLowerCase() === lower);
  return byName?.id ?? value;
}

function ModalShell({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-3xl rounded-lg bg-white shadow-xl dark:bg-gray-950">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-gray-800">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-gray-300 p-2 dark:border-gray-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function TextField({
  label,
  value,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label} {required ? <span className="text-red-500">*</span> : null}
      <input
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 h-10 w-full rounded-md border border-gray-300 px-3 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
      />
    </label>
  );
}

function SecretField({
  label,
  value,
  visible,
  onToggle,
  onChange,
  required = false,
}: {
  label: string;
  value: string;
  visible: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
  required?: boolean;
}) {
  return (
    <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
      {label} {required ? <span className="text-red-500">*</span> : null}
      <span className="mt-2 flex h-10 rounded-md border border-gray-300 dark:border-gray-700 dark:bg-gray-900">
        <input
          value={value}
          type={visible ? "text" : "password"}
          onChange={(event) => onChange(event.target.value)}
          className="min-w-0 flex-1 bg-transparent px-3 text-sm dark:text-white"
        />
        <button
          type="button"
          onClick={onToggle}
          className="inline-flex w-10 items-center justify-center text-gray-500"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
    </label>
  );
}

function IconButton({
  label,
  tone = "default",
  onClick,
  children,
}: {
  label: string;
  tone?: "default" | "danger";
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      className={`rounded-md border p-2 ${
        tone === "danger"
          ? "border-red-200 text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:text-red-300 dark:hover:bg-red-500/10"
          : "border-brand-200 text-brand-600 hover:bg-brand-50 dark:border-brand-500/30 dark:text-brand-300 dark:hover:bg-brand-500/10"
      }`}
    >
      {children}
    </button>
  );
}
