"use client";

import { useState, useMemo, useCallback, useRef, useEffect, type ChangeEvent, type FormEvent } from "react";
import { Plus, MessageSquare, Settings, Upload, Edit2, Trash2, Eye, EyeOff } from "lucide-react";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import Button from "@/components/ui/button/Button";
import { DataTable } from "@/components/tables/DataTable";
import { Modal, ModalHeader, ModalBody } from "@/components/ui/modal/Modal";
import { toast } from "sonner";
import Badge from "@/components/ui/badge/Badge";
import { withAuth } from "@/utils/withAuth";
import { ColumnDef } from "@tanstack/react-table";

import { columns, createActionColumn, MessageRow } from "./columns";
import { cmsApi } from "@/lib/api/modules/cms.service";
import { playerApi } from "@/lib/api/modules/player.service";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { agentsApi, normalizeApiError, settingsApi } from "@/lib/api";
import { apiEnv } from "@/lib/api/env";
import { uploadImageToFirebase } from "@/lib/firebase/storage";

const inputClassName =
  "w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm text-gray-700 shadow-sm focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";

const normalizeMessageRows = (input: unknown): MessageRow[] => {
  const root = input && typeof input === "object" ? (input as Record<string, unknown>) : null;
  const payload = root && root.data !== undefined ? root.data : input;

  let sourceRows: unknown[] = [];
  if (Array.isArray(payload)) {
    sourceRows = payload;
  } else if (payload && typeof payload === "object") {
    sourceRows = Object.values(payload as Record<string, unknown>);
  }

  return sourceRows
    .map((item): MessageRow | null => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : null;
      if (!row) return null;

      const id = String(row.id ?? "");
      const clientId = row.clientId ?? row.clientID;
      const title = String(row.title ?? "");
      const content = String(row.content ?? "");
      const imageValue = String(row.image ?? row.imageUrl ?? "").trim();
      const segmentId =
        row.segmentId != null
          ? String(row.segmentId)
          : row.segment_id != null
            ? String(row.segment_id)
            : undefined;
      const segmentValue = row.segment != null ? String(row.segment) : undefined;
      const segmentName = row.segmentName != null ? String(row.segmentName) : undefined;
      const status = row.status != null ? String(row.status) : undefined;

      if (!id || !title) return null;

      return {
        id,
        clientId: clientId != null ? String(clientId) : undefined,
        title,
        content,
        segment: segmentValue ?? segmentName ?? segmentId,
        ...(imageValue ? { image: imageValue } : {}),
        segmentId,
        segmentName,
        status,
      };
    })
    .filter((row): row is MessageRow => row !== null);
};

interface SmsSettingRow {
  id: string;
  settingsID: string;
  clientId: number;
  displayName: string;
  gatewayName: string;
  senderID: string;
  apiKey: string;
  username: string;
  password: string;
  status: boolean;
}

interface SmsSettingsActionColumnProps {
  onEdit: (row: SmsSettingRow) => void;
  onDelete: (settingsID: string) => void;
}

type AgentOption = {
  value: string;
  label: string;
};

const smsClientId = Number(apiEnv.clientId || 0) || 0;

const maskSensitiveValue = (value: string): string => {
  if (!value) return "-";
  const visibleTail = value.slice(-4);
  return `${"*".repeat(Math.max(6, value.length - 4))}${visibleTail}`;
};

const normalizeSmsSettingRows = (input: unknown): SmsSettingRow[] => {
  const root = input && typeof input === "object" ? (input as Record<string, unknown>) : null;
  const payload = root && root.data !== undefined ? root.data : input;

  let sourceRows: unknown[] = [];
  if (Array.isArray(payload)) {
    sourceRows = payload;
  } else if (payload && typeof payload === "object") {
    sourceRows = Object.values(payload as Record<string, unknown>);
  }

  return sourceRows
    .map((item) => {
      const row = item && typeof item === "object" ? (item as Record<string, unknown>) : null;
      if (!row) return null;

      const id = String(row.id ?? "");
      const settingsID = String(row.settingsID ?? row.settingsId ?? row.id ?? "");
      const clientId = Number(row.clientId ?? row.clientID ?? smsClientId) || smsClientId;
      const displayName = String(row.displayName ?? "");
      const gatewayName = String(row.gatewayName ?? "");
      const senderID = String(row.senderID ?? row.senderId ?? "");
      const apiKey = String(row.apiKey ?? "");
      const username = String(row.username ?? "");
      const password = String(row.password ?? "");
      const status =
        row.status === true ||
        row.status === 1 ||
        String(row.status ?? "").toLowerCase() === "true";

      if (!settingsID && !displayName) return null;

      return {
        id: id || settingsID || `${Date.now()}-${Math.random()}`,
        settingsID: settingsID || `${Date.now()}-${Math.random()}`,
        clientId,
        displayName,
        gatewayName,
        senderID,
        apiKey,
        username,
        password,
        status,
      } satisfies SmsSettingRow;
    })
    .filter((row): row is SmsSettingRow => Boolean(row));
};

const smsSettingsColumns: ColumnDef<SmsSettingRow>[] = [
  {
    accessorKey: "displayName",
    header: "Display Name",
    cell: ({ row }) => (
      <span className="font-semibold text-gray-900 dark:text-gray-100">
        {row.original.displayName}
      </span>
    ),
  },
  {
    accessorKey: "gatewayName",
    header: "Gateway",
    cell: ({ row }) => (
      <span className="capitalize">{row.original.gatewayName}</span>
    ),
  },
  {
    accessorKey: "senderID",
    header: "Sender ID",
  },
  {
    accessorKey: "apiKey",
    header: "API Key",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{maskSensitiveValue(row.original.apiKey)}</span>
    ),
  },
  {
    accessorKey: "username",
    header: "Username",
  },
  {
    accessorKey: "password",
    header: "Password",
    cell: ({ row }) => (
      <span className="font-mono text-xs">{maskSensitiveValue(row.original.password)}</span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <Badge
        variant="solid"
        color={row.original.status ? "success" : "warning"}
      >
        {row.original.status ? "enabled" : "disabled"}
      </Badge>
    ),
  },
];

const createSmsSettingsActionColumn = ({
  onEdit,
  onDelete,
}: SmsSettingsActionColumnProps): ColumnDef<SmsSettingRow> => ({
  id: "action",
  header: "Action",
  cell: ({ row }) => (
    <div className="flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="sm"
        onClick={() => onEdit(row.original)}
        className="p-2 h-auto"
      >
        <Edit2 className="h-3.5 w-3.5" />
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onDelete(row.original.settingsID)}
        className="p-2 h-auto text-error-600 hover:bg-error-50"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </Button>
    </div>
  ),
});

function MessagingPage() {
  const [segmentOptions, setSegmentOptions] = useState<Array<{ value: string; label: string }>>([]);
  const [activeTab, setActiveTab] = useState("messages");
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMessage, setEditingMessage] = useState<MessageRow | null>(null);
  const [isSendNowModalOpen, setIsSendNowModalOpen] = useState(false);
  const [sendNowTargetMessage, setSendNowTargetMessage] = useState<MessageRow | null>(null);
  const [agentOptions, setAgentOptions] = useState<AgentOption[]>([]);
  const [selectedAgentId, setSelectedAgentId] = useState("");
  const [isLoadingAgents, setIsLoadingAgents] = useState(false);
  const [isSendingNow, setIsSendingNow] = useState(false);
  const [isSmsLoading, setIsSmsLoading] = useState(false);

  // SMS Settings State (UI-first; endpoint hookup comes next phase)
  const [smsSettingsRows, setSmsSettingsRows] = useState<SmsSettingRow[]>([]);
  const [isSmsSettingsModalOpen, setIsSmsSettingsModalOpen] = useState(false);
  const [editingSmsSetting, setEditingSmsSetting] = useState<SmsSettingRow | null>(null);
  const [showSmsApiKey, setShowSmsApiKey] = useState(false);
  const [showSmsPassword, setShowSmsPassword] = useState(false);
  const [smsFormValues, setSmsFormValues] = useState({
    displayName: "",
    gatewayName: "",
    senderID: "",
    apiKey: "",
    username: "",
    password: "",
    status: false,
  });

  const [formValues, setFormValues] = useState({
    title: "",
    content: "",
    image: "",
    segmentId: "",
  });
  const [imagePreview, setImagePreview] = useState<string>("");
  const [selectedImageFile, setSelectedImageFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadSendNowAgents = useCallback(async () => {
    try {
      setIsLoadingAgents(true);
      const options: AgentOption[] = [];
      let page = 1;
      let lastPage = 1;

      do {
        const response = (await agentsApi.getAgents({
          page,
          search: "",
          agent_type: "",
          state_id: "",
        })) as {
          data?: {
            data?: Array<Record<string, unknown>>;
            meta?: { lastPage?: number };
          };
        };

        const list = Array.isArray(response?.data?.data) ? response.data.data : [];
        const mapped = list
          .map((item) => {
            const id = String(item.id ?? item.username ?? "").trim();
            const username = String(item.username ?? "").trim();
            const name = String(item.name ?? `${item.firstName ?? ""} ${item.lastName ?? ""}`.trim()).trim();
            if (!id) return null;
            return {
              value: id,
              label: username ? `${username}${name ? ` - ${name}` : ""}` : id,
            } satisfies AgentOption;
          })
          .filter((option): option is AgentOption => Boolean(option));

        options.push(...mapped);
        lastPage = Number(response?.data?.meta?.lastPage ?? 1) || 1;
        page += 1;
      } while (page <= lastPage);

      const uniqueOptions = Array.from(
        new Map(options.map((option) => [option.value, option])).values()
      );
      setAgentOptions(uniqueOptions);
    } catch {
      setAgentOptions([]);
      toast.error("Failed to load agents");
    } finally {
      setIsLoadingAgents(false);
    }
  }, []);

  // Fetch Data
  useEffect(() => {
    if (activeTab === "messages") {
      void loadMessages();
    } else if (activeTab === "sms-settings") {
      void loadSmsSettings();
    }
  }, [activeTab]);

  useEffect(() => {
    let cancelled = false;

    const loadSegments = async () => {
      try {
        const data = await playerApi.getPlayerSegments();
        if (cancelled) return;

        const payload =
          data && typeof data === "object" && (data as { data?: unknown }).data !== undefined
            ? (data as { data?: unknown }).data
            : data;

        let rows: unknown[] = [];
        if (Array.isArray(payload)) {
          rows = payload;
        } else if (payload && typeof payload === "object") {
          const record = payload as Record<string, unknown>;
          const looksLikeSingleSegment = record.id !== undefined || record.title !== undefined;
          rows = looksLikeSingleSegment ? [record] : Object.values(record);
        }

        const options = rows
          .map((segment) => {
            const row = (segment ?? {}) as Record<string, unknown>;
            const id = String(row.id ?? row.segmentId ?? row.value ?? "");
            const name = String(row.name ?? row.title ?? row.segmentName ?? row.label ?? "");
            if (!id || !name) return null;
            return { value: id, label: name };
          })
          .filter((option): option is { value: string; label: string } => Boolean(option));

        setSegmentOptions(options);
      } catch {
        setSegmentOptions([]);
      }
    };

    void loadSegments();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadMessages = async () => {
    try {
      setIsLoading(true);
      const data = await cmsApi.fetchMessages();
      setMessages(normalizeMessageRows(data));
    } catch {
      toast.error("Failed to load messages");
    } finally {
      setIsLoading(false);
    }
  };

  const loadSmsSettings = async () => {
    try {
      setIsSmsLoading(true);
      const data = await settingsApi.getSmsSettings(smsClientId);
      setSmsSettingsRows(normalizeSmsSettingRows(data));
    } catch (error) {
      const apiError = normalizeApiError(error);
      toast.error(apiError.message || "Failed to load SMS settings");
      setSmsSettingsRows([]);
    } finally {
      setIsSmsLoading(false);
    }
  };

  const openCreateSmsSettingsModal = () => {
    setEditingSmsSetting(null);
    setShowSmsApiKey(false);
    setShowSmsPassword(false);
    setSmsFormValues({
      displayName: "",
      gatewayName: "",
      senderID: "",
      apiKey: "",
      username: "",
      password: "",
      status: false,
    });
    setIsSmsSettingsModalOpen(true);
  };

  const handleEditSmsSetting = useCallback((setting: SmsSettingRow) => {
    setEditingSmsSetting(setting);
    setShowSmsApiKey(false);
    setShowSmsPassword(false);
    setSmsFormValues({
      displayName: setting.displayName,
      gatewayName: setting.gatewayName,
      senderID: setting.senderID,
      apiKey: setting.apiKey,
      username: setting.username,
      password: setting.password,
      status: setting.status,
    });
    setIsSmsSettingsModalOpen(true);
  }, []);

const handleDeleteSmsSetting = useCallback((settingsID: string) => {
    setSmsSettingsRows((prev) => prev.filter((row) => row.settingsID !== settingsID));
    toast.success("SMS setting deleted");
  }, []);

  const openCreateModal = () => {
    setEditingMessage(null);
    setFormValues({ title: "", content: "", image: "", segmentId: "" });
    setImagePreview("");
    setSelectedImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsModalOpen(true);
  };

  const handleEdit = useCallback((message: MessageRow) => {
    setEditingMessage(message);
    setFormValues({
      title: message.title,
      content: message.content,
      image: message.image || "",
      segmentId: message.segmentId || "",
    });
    setImagePreview(message.image || "");
    setSelectedImageFile(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setIsModalOpen(true);
  }, []);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedImageFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = reader.result as string;
        setImagePreview(result);
        setFormValues((prev) => ({ ...prev, image: result }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleDelete = useCallback(async (id: string) => {
    try {
      setIsLoading(true);
      await cmsApi.deleteMessage(id);
      setMessages((prev) => prev.filter((m) => m.id !== id));
      toast.success("Message deleted");
    } catch {
      toast.error("Failed to delete message");
    } finally {
      setIsLoading(false);
    }
  }, []);

  const handleSendNow = useCallback((message: MessageRow) => {
    setSendNowTargetMessage(message);
    setSelectedAgentId("");
    setIsSendNowModalOpen(true);
    void loadSendNowAgents();
  }, [loadSendNowAgents]);

  const handleConfirmSendNow = async () => {
    if (!sendNowTargetMessage) return;
    if (!selectedAgentId.trim()) {
      toast.error("Please select an agent");
      return;
    }

    try {
      setIsSendingNow(true);
      await cmsApi.sendMessage({
        messageId: sendNowTargetMessage.id,
        userId: selectedAgentId.trim(),
      });
      toast.success(`Message "${sendNowTargetMessage.title}" sent successfully.`);
      setIsSendNowModalOpen(false);
    } catch (error) {
      const apiError = normalizeApiError(error);
      toast.error(apiError.message ?? "Failed to send message.");
    } finally {
      setIsSendingNow(false);
    }
  };

  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();

    try {
      setIsLoading(true);
      let imageUrl: string | undefined = imagePreview || formValues.image || undefined;
      if (selectedImageFile) {
        imageUrl = await uploadImageToFirebase(
          selectedImageFile,
          `messages/${Number(apiEnv.clientId || 0)}`
        );
      }

      const payload = {
        title: formValues.title.trim(),
        clientId: Number(apiEnv.clientId || 0),
        content: formValues.content.trim(),
        segment:
          segmentOptions.find((option) => option.value === formValues.segmentId)?.label ||
          formValues.segmentId.trim() ||
          "all",
        imageUrl,
      };

      if (editingMessage) {
        await cmsApi.updateMessage({ ...payload, id: editingMessage.id });
        toast.success("Updated successfully");
      } else {
        await cmsApi.saveMessage(payload);
        toast.success("Created successfully");
      }
      setIsModalOpen(false);
      setSelectedImageFile(null);
      await loadMessages();
    } catch {
      toast.error(editingMessage ? "Failed to update" : "Failed to create");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSmsSettingsSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const payload = {
      clientId: smsClientId,
      displayName: smsFormValues.displayName.trim(),
      gatewayName: smsFormValues.gatewayName.trim(),
      senderID: smsFormValues.senderID.trim(),
      apiKey: smsFormValues.apiKey.trim(),
      username: smsFormValues.username.trim(),
      password: smsFormValues.password.trim(),
      enable: smsFormValues.status,
    };

    if (
      !payload.displayName ||
      !payload.gatewayName ||
      !payload.senderID ||
      !payload.apiKey ||
      !payload.username ||
      !payload.password
    ) {
      toast.error("All SMS settings fields are required");
      return;
    }

    try {
      setIsSmsLoading(true);
      await settingsApi.saveSmsSettings({
        ...payload,
        settingsID: editingSmsSetting?.settingsID,
      });
      toast.success(editingSmsSetting ? "SMS setting updated" : "SMS setting created");
      await loadSmsSettings();
      setIsSmsSettingsModalOpen(false);
      setEditingSmsSetting(null);
    } catch (error) {
      const apiError = normalizeApiError(error);
      toast.error(apiError.message || "Failed to save SMS setting");
    } finally {
      setIsSmsLoading(false);
    }
  };

  const columnsWithActions = useMemo(
    () => [...columns, createActionColumn({ onEdit: handleEdit, onDelete: handleDelete, onSendNow: handleSendNow })],
    [handleEdit, handleDelete, handleSendNow]
  );

  const smsColumnsWithActions = useMemo(
    () => [...smsSettingsColumns, createSmsSettingsActionColumn({ onEdit: handleEditSmsSetting, onDelete: handleDeleteSmsSetting })],
    [handleDeleteSmsSetting, handleEditSmsSetting]
  );

  return (
    <div className="space-y-6 p-4">
      <PageBreadcrumb pageTitle="Messaging & Communications" />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="mb-6 p-1 bg-gray-100 dark:bg-gray-800 rounded-xl max-w-md">
          <TabsTrigger value="messages" className="flex-1 px-6 py-2.5 rounded-lg">
            <MessageSquare className="w-4 h-4 mr-2" /> Messages
          </TabsTrigger>
          <TabsTrigger value="sms-settings" className="flex-1 px-6 py-2.5 rounded-lg">
            <Settings className="w-4 h-4 mr-2" /> SMS Settings
          </TabsTrigger>
        </TabsList>

        <TabsContent value="messages" className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="flex justify-end">
            <Button
              onClick={openCreateModal}
              startIcon={<Plus className="h-4 w-4" />}
              className="w-fit bg-brand-500 hover:bg-brand-600 text-white"
            >
              Add New Message
            </Button>
          </div>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-center justify-between bg-brand-500 p-5 text-white">
              <div className="flex items-center gap-2 font-semibold">
                <MessageSquare className="h-5 w-5" />
                Messages
              </div>
              <Badge variant="solid" color="neutral" className="bg-white/20 text-white border-none">
                {messages.length} Total
              </Badge>
            </div>
            <div className="p-4">
              <DataTable columns={columnsWithActions} data={messages} loading={isLoading} />
            </div>
          </section>
        </TabsContent>

        <TabsContent value="sms-settings" className="space-y-6 animate-in fade-in slide-in-from-bottom-2">
          <div className="mb-4 flex justify-end">
            <Button
              onClick={openCreateSmsSettingsModal}
              startIcon={<Plus className="h-4 w-4" />}
              className="w-fit bg-brand-500 hover:bg-brand-600 text-white"
            >
              Add SMS Setting
            </Button>
          </div>

          <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-950">
            <div className="flex items-center justify-between bg-brand-500 p-5 text-white">
              <div className="flex items-center gap-2 font-semibold">
                <Settings className="h-5 w-5" />
                SMS Settings
              </div>
              <Badge variant="solid" color="neutral" className="bg-white/20 text-white border-none">
                {smsSettingsRows.length} Total
              </Badge>
            </div>
            <div className="p-4">
              <DataTable columns={smsColumnsWithActions} data={smsSettingsRows} loading={isSmsLoading} />
            </div>
          </section>
        </TabsContent>
      </Tabs>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} size="lg">
        <ModalHeader>{editingMessage ? "Edit Message" : "Add New Message"}</ModalHeader>
        <ModalBody className="py-6">
          <form onSubmit={handleFormSubmit} className="space-y-5">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Title
              </label>
              <input
                type="text"
                className={inputClassName}
                value={formValues.title}
                onChange={(e) => setFormValues({ ...formValues, title: e.target.value })}
                placeholder="Enter message title"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Segment
              </label>
              <select
                className={inputClassName}
                value={formValues.segmentId}
                onChange={(e) => setFormValues({ ...formValues, segmentId: e.target.value })}
              >
                <option value="">All Segments</option>
                {segmentOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Select Image
              </label>
              <div className="flex flex-col gap-3">
                <div className="flex items-center gap-3">
                  <label className="flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm font-medium text-gray-600 transition hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300">
                    <Upload className="h-4 w-4" />
                    <span>Choose File</span>
                    <input
                      type="file"
                      ref={fileInputRef}
                      className="hidden"
                      accept="image/*"
                      onChange={handleFileChange}
                    />
                  </label>
                  <span className="text-xs text-gray-400">
                    {fileInputRef.current?.files?.[0]?.name || "No file chosen"}
                  </span>
                </div>
                {imagePreview && (
                  <div className="relative h-20 w-20 overflow-hidden rounded-lg border border-gray-200 dark:border-gray-700">
                    <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      onClick={() => {
                        setImagePreview("");
                        setSelectedImageFile(null);
                        setFormValues((prev) => ({ ...prev, image: "" }));
                        if (fileInputRef.current) fileInputRef.current.value = "";
                      }}
                      className="absolute top-1 right-1 bg-white/80 dark:bg-black/50 p-0.5 rounded-full hover:bg-white dark:hover:bg-black"
                    >
                      <Plus className="h-3 w-3 rotate-45" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Content
              </label>
              <textarea
                rows={5}
                className={inputClassName}
                value={formValues.content}
                onChange={(e) => setFormValues({ ...formValues, content: e.target.value })}
                placeholder="Enter message content..."
                required
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsModalOpen(false)}
                className="bg-gray-100 border-none text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </Button>
               <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : "Save Message"}
              </Button>
            </div>
          </form>
        </ModalBody>
      </Modal>

      <Modal isOpen={isSendNowModalOpen} onClose={() => setIsSendNowModalOpen(false)} size="md">
        <ModalHeader>Send Message Now</ModalHeader>
        <ModalBody className="space-y-5 py-6">
          <div className="space-y-2">
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Message:{" "}
              <span className="font-semibold text-gray-900 dark:text-gray-100">
                {sendNowTargetMessage?.title ?? "-"}
              </span>
            </p>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
              Agent
            </label>
            <select
              className={inputClassName}
              value={selectedAgentId}
              onChange={(event) => setSelectedAgentId(event.target.value)}
              disabled={isLoadingAgents}
            >
              <option value="">
                {isLoadingAgents ? "Loading agents..." : "Select an agent"}
              </option>
              {agentOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsSendNowModalOpen(false)}
              className="bg-gray-100 border-none text-gray-700 hover:bg-gray-200"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleConfirmSendNow}
              disabled={isSendingNow || !selectedAgentId.trim() || isLoadingAgents}
            >
              {isSendingNow ? "Sending..." : "Send"}
            </Button>
          </div>
        </ModalBody>
      </Modal>

      <Modal isOpen={isSmsSettingsModalOpen} onClose={() => setIsSmsSettingsModalOpen(false)} size="lg">
        <ModalHeader>{editingSmsSetting ? "Edit SMS Setting" : "Add SMS Setting"}</ModalHeader>
        <ModalBody className="py-6">
          <form onSubmit={handleSmsSettingsSubmit} className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Display Name
              </label>
              <input
                type="text"
                className={inputClassName}
                value={smsFormValues.displayName}
                onChange={(e) => setSmsFormValues({ ...smsFormValues, displayName: e.target.value })}
                placeholder="Enter display name"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Gateway Name
              </label>
              <input
                type="text"
                className={inputClassName}
                value={smsFormValues.gatewayName}
                onChange={(e) => setSmsFormValues({ ...smsFormValues, gatewayName: e.target.value })}
                placeholder="Ex: termii"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Sender ID
              </label>
              <input
                type="text"
                className={inputClassName}
                placeholder="Ex: SBE_ADMIN"
                value={smsFormValues.senderID}
                onChange={(e) => setSmsFormValues({ ...smsFormValues, senderID: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Username
              </label>
              <input
                type="text"
                className={inputClassName}
                placeholder="Enter username"
                value={smsFormValues.username}
                onChange={(e) => setSmsFormValues({ ...smsFormValues, username: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                API Key
              </label>
              <div className="relative">
                <input
                  type={showSmsApiKey ? "text" : "password"}
                  className={`${inputClassName} pr-10`}
                  placeholder="Enter API key"
                  value={smsFormValues.apiKey}
                  onChange={(e) => setSmsFormValues({ ...smsFormValues, apiKey: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSmsApiKey((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
                  aria-label={showSmsApiKey ? "Hide API key" : "Show API key"}
                >
                  {showSmsApiKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Password
              </label>
              <div className="relative">
                <input
                  type={showSmsPassword ? "text" : "password"}
                  className={`${inputClassName} pr-10`}
                  placeholder="Enter password"
                  value={smsFormValues.password}
                  onChange={(e) => setSmsFormValues({ ...smsFormValues, password: e.target.value })}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowSmsPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 dark:text-gray-300 dark:hover:text-white"
                  aria-label={showSmsPassword ? "Hide password" : "Show password"}
                >
                  {showSmsPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-2 md:col-span-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">
                Status
              </label>
              <select
                className={inputClassName}
                value={String(smsFormValues.status)}
                onChange={(e) =>
                  setSmsFormValues({
                    ...smsFormValues,
                    status: e.target.value === "true",
                  })
                }
              >
                <option value="true">true</option>
                <option value="false">false</option>
              </select>
            </div>

            <div className="md:col-span-2 flex items-center justify-end gap-3 pt-4 border-t border-gray-100 dark:border-gray-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsSmsSettingsModalOpen(false)}
                className="bg-gray-100 border-none text-gray-700 hover:bg-gray-200"
                disabled={isSmsLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSmsLoading}>
                {isSmsLoading ? "Saving..." : editingSmsSetting ? "Update Setting" : "Save Setting"}
              </Button>
            </div>
          </form>
        </ModalBody>
      </Modal>
    </div>
  );
}

export default withAuth(MessagingPage);
