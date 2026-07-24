import { newApiClient, unwrapData } from "../client";
import { apiEnv } from "../env";

const clientId = Number(apiEnv.clientId);

export interface CmsPageRecord {
  id: number | string;
  clientId: number;
  title: string;
  url: string | null;
  target: string;
  content: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
  slug: string;
}

export interface CreateCmsPagePayload {
  title: string;
  slug: string;
  content: string;
  target: string;
  clientId?: number;
  createdBy: string;
}

export interface UpdateCmsPagePayload {
  id: number | string;
  clientId?: number;
  title: string;
  url: string | null;
  target: string;
  content: string;
  createdBy: string;
  createdAt: unknown;
  updatedAt: unknown;
  slug: string;
}

export interface SaveMessagePayload {
  title: string;
  clientId: number;
  content: string;
  segment?: string;
  segmentId?: string | number;
  segment_id?: string | number;
  imageUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UpdateMessagePayload extends SaveMessagePayload {
  id: string | number;
}

export const cmsApi = {
  // Pages
  getPages(inputClientId: number = clientId) {
    return unwrapData(
      newApiClient.get(
        `/admin/content-management/pages?clientId=${encodeURIComponent(inputClientId)}`
      )
    );
  },

  getPageById(id: string | number, inputClientId: number = clientId) {
    return unwrapData(
      newApiClient.get(
        `/admin/content-management/page/${id}?clientId=${encodeURIComponent(inputClientId)}`
      )
    );
  },

  createPage(payload: CreateCmsPagePayload) {
    return unwrapData(
      newApiClient.post(`/admin/content-management/create-page`, {
        ...payload,
        clientId: payload.clientId ?? clientId,
      })
    );
  },

  updatePage(payload: UpdateCmsPagePayload) {
    return unwrapData(
      newApiClient.put(`/admin/content-management/page`, {
        ...payload,
        clientId: payload.clientId ?? clientId,
      })
    );
  },

  deletePage(id: string | number, inputClientId: number = clientId) {
    return unwrapData(
      newApiClient.delete(
        `/admin/content-management/page/${id}?clientId=${encodeURIComponent(inputClientId)}`
      )
    );
  },

  // SMS Settings
  saveSmsSettings(payload: unknown) {
    return unwrapData(
      newApiClient.post(`/admin/sms/settings`, payload)
    );
  },

  fetchSmsSettings() {
    return unwrapData(
      newApiClient.get(`/admin/sms/settings`)
    );
  },

  // Messaging
  saveMessage(payload: SaveMessagePayload) {
    const { segmentId, segment_id, segment, ...restPayload } = payload;
    const mappedSegment =
      (segment ?? segmentId ?? segment_id ?? "")
        .toString()
        .trim() || "all";

    return unwrapData(
      newApiClient.post(`/admin/create-message`, {
        ...restPayload,
        clientId: restPayload.clientId ?? clientId,
        segment: mappedSegment,
      })
    );
  },

  fetchMessages() {
    return unwrapData(
      newApiClient.get(`/admin/messages?clientId=${encodeURIComponent(String(clientId))}`)
    );
  },

  fetchMessageById(id: string | number) {
    return unwrapData(
      newApiClient.get(`/admin/message/${id}`)
    );
  },

  deleteMessage(id: string | number) {
    return unwrapData(
      newApiClient.delete(`/admin/message/${id}`)
    );
  },

  updateMessage(payload: UpdateMessagePayload) {
    const { segmentId, segment_id, segment, ...restPayload } = payload;
    const mappedSegment =
      (segment ?? segmentId ?? segment_id ?? "")
        .toString()
        .trim() || "all";

    return unwrapData(
      newApiClient.put(`/admin/message`, {
        ...restPayload,
        clientId: restPayload.clientId ?? clientId,
        segment: mappedSegment,
      })
    );
  },

  sendMessage(payload: {
    messageId?: string;
    title?: string;
    description?: string;
    userId?: string | number;
    userIds?: Array<string | number>;
    clientId?: number;
  }) {
    return unwrapData(
      newApiClient.post(`/admin/send-message`, {
        clientId: payload.clientId ?? clientId,
        messageId: payload.messageId,
        title: payload.title ?? "",
        description: payload.description ?? "",
        userId: payload.userId,
        userIds: payload.userIds ?? [],
      })
    );
  },
};
