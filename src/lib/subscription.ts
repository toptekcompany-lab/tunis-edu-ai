"use client";

import { useCallback, useEffect, useState } from "react";

export const FREE_MESSAGES_LIMIT = 3;

const DEVICE_ID_STORAGE_KEY = "rafiqi_device_id_v1";
const FREE_COUNT_STORAGE_KEY = "rafiqi_free_messages_v1";
const ACTIVATION_STORAGE_KEY = "rafiqi_activation_v1";

export interface ActivationRecord {
  activated: boolean;
  activationKey: string;
  parentPhone?: string;
  expiresAt: string | null;
  activatedAt: string;
  devicesUsed?: number;
}

export interface SubscriptionState {
  deviceId: string;
  freeMessagesUsed: number;
  activation: ActivationRecord | null;
}

function generateDeviceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateDeviceId(): string {
  if (typeof window === "undefined") return "server";
  try {
    let existing = localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (!existing) {
      existing = generateDeviceId();
      localStorage.setItem(DEVICE_ID_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return generateDeviceId();
  }
}

export function loadSubscriptionState(): SubscriptionState {
  if (typeof window === "undefined") {
    return {
      deviceId: "server",
      freeMessagesUsed: 0,
      activation: null,
    };
  }

  const deviceId = getOrCreateDeviceId();
  let freeMessagesUsed = 0;
  let activation: ActivationRecord | null = null;

  try {
    const rawCount = localStorage.getItem(FREE_COUNT_STORAGE_KEY);
    const parsed = rawCount ? Number(rawCount) : 0;
    freeMessagesUsed = Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    freeMessagesUsed = 0;
  }

  try {
    const rawAct = localStorage.getItem(ACTIVATION_STORAGE_KEY);
    if (rawAct) {
      const parsedAct = JSON.parse(rawAct) as ActivationRecord;
      if (parsedAct?.activated) {
        // التحقق محلياً من تاريخ انتهاء الصلاحية إن وجد
        if (
          parsedAct.expiresAt &&
          new Date(parsedAct.expiresAt).getTime() <= Date.now()
        ) {
          localStorage.removeItem(ACTIVATION_STORAGE_KEY);
          activation = null;
        } else {
          activation = parsedAct;
        }
      }
    }
  } catch {
    activation = null;
  }

  return { deviceId, freeMessagesUsed, activation };
}

function emitSubscriptionUpdate() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event("subscription-updated"));
  }
}

export function saveActivationRecord(record: ActivationRecord) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ACTIVATION_STORAGE_KEY, JSON.stringify(record));
    emitSubscriptionUpdate();
  } catch {
    // ignore storage errors
  }
}

export function incrementFreeMessageCount(): number {
  if (typeof window === "undefined") return 0;
  try {
    const current = loadSubscriptionState().freeMessagesUsed;
    const next = current + 1;
    localStorage.setItem(FREE_COUNT_STORAGE_KEY, String(next));
    emitSubscriptionUpdate();
    return next;
  } catch {
    return 0;
  }
}

export function useSubscription() {
  const [subState, setSubState] = useState<SubscriptionState>({
    deviceId: "",
    freeMessagesUsed: 0,
    activation: null,
  });
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setSubState(loadSubscriptionState());
    setMounted(true);

    const handleSync = () => {
      setSubState(loadSubscriptionState());
    };
    window.addEventListener("subscription-updated", handleSync);
    window.addEventListener("storage", handleSync);
    return () => {
      window.removeEventListener("subscription-updated", handleSync);
      window.removeEventListener("storage", handleSync);
    };
  }, []);

  const isActivated = Boolean(subState.activation?.activated);
  const remainingFree = Math.max(
    0,
    FREE_MESSAGES_LIMIT - subState.freeMessagesUsed
  );
  const canSendUserMessage = isActivated || remainingFree > 0;

  const consumeFreeMessage = useCallback(() => {
    if (loadSubscriptionState().activation?.activated) return;
    incrementFreeMessageCount();
  }, []);

  const activateWithKey = useCallback((record: ActivationRecord) => {
    saveActivationRecord(record);
  }, []);

  return {
    mounted,
    deviceId: subState.deviceId,
    freeMessagesUsed: subState.freeMessagesUsed,
    remainingFree,
    isActivated,
    activation: subState.activation,
    canSendUserMessage,
    consumeFreeMessage,
    activateWithKey,
  };
}
