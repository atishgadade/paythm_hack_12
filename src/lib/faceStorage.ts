export interface CustomerFaceProfile {
  id: string;
  partyId?: string | null | undefined;
  name: string;
  phone: string;
  descriptor: number[];
  avatarThumbnail: string;
  visitCount: number;
  createdAt: string;
  lastVisited: string;
}

const STORAGE_PREFIX = "vyaparmitra_face_profiles";

export function getFaceStorageKey(merchantId?: string | null): string {
  const cleanId = merchantId?.trim();
  return cleanId ? `${STORAGE_PREFIX}_${cleanId}` : `${STORAGE_PREFIX}_default`;
}

function createProfileId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `face_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

function isValidProfile(value: unknown): value is CustomerFaceProfile {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate["id"] === "string" &&
    typeof candidate["name"] === "string" &&
    Array.isArray(candidate["descriptor"]) &&
    candidate["descriptor"].length === 128 &&
    typeof candidate["visitCount"] === "number" &&
    typeof candidate["createdAt"] === "string" &&
    typeof candidate["lastVisited"] === "string"
  );
}

export function loadFaceProfiles(merchantId?: string | null): CustomerFaceProfile[] {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(getFaceStorageKey(merchantId));
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidProfile).map((item) => ({
      id: item.id,
      partyId: item.partyId ?? null,
      name: item.name,
      phone: typeof item.phone === "string" ? item.phone : "",
      descriptor: item.descriptor.map((n) => Number(n) || 0),
      avatarThumbnail: typeof item.avatarThumbnail === "string" ? item.avatarThumbnail : "",
      visitCount: Math.max(1, Math.floor(item.visitCount || 1)),
      createdAt: item.createdAt,
      lastVisited: item.lastVisited,
    }));
  } catch {
    return [];
  }
}

export function persistFaceProfiles(
  merchantId: string | null | undefined,
  profiles: CustomerFaceProfile[],
): void {
  if (typeof window === "undefined" || typeof window.localStorage === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(getFaceStorageKey(merchantId), JSON.stringify(profiles));
  } catch {
    // Strip heavy thumbnails only if quota is exceeded so descriptors remain usable.
    const compact = profiles.map((p) => ({ ...p, avatarThumbnail: "" }));
    window.localStorage.setItem(getFaceStorageKey(merchantId), JSON.stringify(compact));
  }
}

export interface NewCustomerFaceInput {
  name: string;
  phone?: string | undefined;
  partyId?: string | null | undefined;
  descriptor: Float32Array | number[];
  avatarThumbnail: string;
  nowIso?: string | undefined;
}

export function saveNewFaceProfile(
  merchantId: string | null | undefined,
  input: NewCustomerFaceInput,
): { profile: CustomerFaceProfile; profiles: CustomerFaceProfile[] } {
  const now = input.nowIso ?? new Date().toISOString();
  const profile: CustomerFaceProfile = {
    id: createProfileId(),
    partyId: input.partyId ?? null,
    name: input.name.trim(),
    phone: (input.phone ?? "").trim(),
    descriptor: Array.from(input.descriptor, (v) => Number(v) || 0),
    avatarThumbnail: input.avatarThumbnail,
    visitCount: 1,
    createdAt: now,
    lastVisited: now,
  };
  const existing = loadFaceProfiles(merchantId);
  const next = [profile, ...existing];
  persistFaceProfiles(merchantId, next);
  return { profile, profiles: next };
}

export function recordFaceVisit(
  merchantId: string | null | undefined,
  profileId: string,
  nowIso?: string | undefined,
): { updated: CustomerFaceProfile | null; profiles: CustomerFaceProfile[] } {
  const now = nowIso ?? new Date().toISOString();
  const existing = loadFaceProfiles(merchantId);
  let updated: CustomerFaceProfile | null = null;

  const next = existing.map((item) => {
    if (item.id !== profileId) return item;
    updated = {
      ...item,
      visitCount: item.visitCount + 1,
      lastVisited: now,
    };
    return updated;
  });

  if (updated) {
    persistFaceProfiles(merchantId, next);
  }
  return { updated, profiles: next };
}

export function deleteFaceProfile(
  merchantId: string | null | undefined,
  profileId: string,
): CustomerFaceProfile[] {
  const existing = loadFaceProfiles(merchantId);
  const next = existing.filter((item) => item.id !== profileId);
  persistFaceProfiles(merchantId, next);
  return next;
}

export function shouldGreetCustomer(
  lastGreetedMap: Map<string, number>,
  customerId: string,
  nowMs: number,
  cooldownMs = 20_000,
): boolean {
  const previous = lastGreetedMap.get(customerId);
  if (previous === undefined) return true;
  return nowMs - previous >= cooldownMs;
}
