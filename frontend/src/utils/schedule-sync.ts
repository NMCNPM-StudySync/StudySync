export type ScheduleSyncReason = 'meeting-response' | 'meeting-created' | 'calendar-updated';

export interface ScheduleSyncEvent {
  reason: ScheduleSyncReason;
  groupId?: string;
  proposalId?: string;
  timestamp: number;
}

interface InternalScheduleSyncPayload extends ScheduleSyncEvent {
  sourceTabId: string;
}

const CUSTOM_EVENT_NAME = 'studysync:schedule-updated';
const BROADCAST_CHANNEL_NAME = 'studysync-schedule-sync';
const CURRENT_TAB_ID = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

function createChannel(): BroadcastChannel | null {
  if (typeof BroadcastChannel === 'undefined') {
    return null;
  }
  try {
    return new BroadcastChannel(BROADCAST_CHANNEL_NAME);
  } catch {
    return null;
  }
}

export function notifyScheduleUpdated(detail: Omit<ScheduleSyncEvent, 'timestamp'>): void {
  const payload: InternalScheduleSyncPayload = {
    ...detail,
    timestamp: Date.now(),
    sourceTabId: CURRENT_TAB_ID,
  };

  if (typeof window !== 'undefined' && typeof CustomEvent !== 'undefined') {
    window.dispatchEvent(
      new CustomEvent<InternalScheduleSyncPayload>(CUSTOM_EVENT_NAME, { detail: payload }),
    );
  }

  const channel = createChannel();
  if (channel) {
    try {
      channel.postMessage(payload);
    } catch {
      // Bỏ qua nếu trình duyệt không hỗ trợ hoặc hạn chế BroadcastChannel
    } finally {
      channel.close();
    }
  }
}

export function subscribeScheduleUpdated(listener: (event: ScheduleSyncEvent) => void): () => void {
  const handleWindowEvent = (raw: Event) => {
    const customEvent = raw as CustomEvent<InternalScheduleSyncPayload>;
    if (customEvent.detail) {
      listener({
        reason: customEvent.detail.reason,
        groupId: customEvent.detail.groupId,
        proposalId: customEvent.detail.proposalId,
        timestamp: customEvent.detail.timestamp,
      });
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener(CUSTOM_EVENT_NAME, handleWindowEvent);
  }

  const channel = createChannel();
  if (channel) {
    channel.onmessage = (message: MessageEvent<InternalScheduleSyncPayload>) => {
      const data = message.data;
      if (!data || data.sourceTabId === CURRENT_TAB_ID) {
        return;
      }
      listener({
        reason: data.reason,
        groupId: data.groupId,
        proposalId: data.proposalId,
        timestamp: data.timestamp,
      });
    };
  }

  return () => {
    if (typeof window !== 'undefined') {
      window.removeEventListener(CUSTOM_EVENT_NAME, handleWindowEvent);
    }
    if (channel) {
      channel.close();
    }
  };
}
