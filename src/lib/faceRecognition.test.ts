import { beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_FACE_MATCH_THRESHOLD,
  euclideanDistance,
  findBestFaceMatch,
} from "./faceRecognition";
import {
  deleteFaceProfile,
  getFaceStorageKey,
  loadFaceProfiles,
  recordFaceVisit,
  saveNewFaceProfile,
  shouldGreetCustomer,
} from "./faceStorage";

function makeDescriptor(seed: number, offset = 0): number[] {
  return Array.from({ length: 128 }, (_, idx) => {
    const val = Math.sin(seed * 13 + idx * 0.37) * 0.15;
    return idx === 0 ? val + offset : val;
  });
}

describe("Smart Counter face recognition & storage", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("computes Euclidean distance accurately for 128-D descriptors", () => {
    const a = makeDescriptor(1, 0);
    const b = makeDescriptor(1, 0.3);
    expect(euclideanDistance(a, a)).toBe(0);
    expect(euclideanDistance(a, b)).toBeCloseTo(0.3, 5);
  });

  it("matches faces within threshold and rejects unknown faces", () => {
    const amit = saveNewFaceProfile("m1", {
      name: "Amit Verma",
      phone: "9876543210",
      descriptor: makeDescriptor(1),
      avatarThumbnail: "data:image/jpeg;base64,test",
      nowIso: "2026-12-01T10:00:00.000Z",
    }).profile;

    const closeMatch = findBestFaceMatch(
      makeDescriptor(1, 0.25),
      [amit],
      DEFAULT_FACE_MATCH_THRESHOLD,
    );
    expect(closeMatch?.profile.name).toBe("Amit Verma");
    expect(closeMatch?.distance).toBeCloseTo(0.25, 3);

    const unknownMatch = findBestFaceMatch(
      makeDescriptor(9, 0.8),
      [amit],
      DEFAULT_FACE_MATCH_THRESHOLD,
    );
    expect(unknownMatch).toBeNull();
  });

  it("increments visitCount, updates lastVisited, and deletes customer profiles", () => {
    const { profile } = saveNewFaceProfile("m2", {
      name: "Neha Kulkarni",
      phone: "",
      descriptor: makeDescriptor(2),
      avatarThumbnail: "",
      nowIso: "2026-12-01T09:00:00.000Z",
    });

    expect(profile.visitCount).toBe(1);
    expect(loadFaceProfiles("m2")).toHaveLength(1);
    expect(getFaceStorageKey("m2")).toBe("vyaparmitra_face_profiles_m2");

    const { updated } = recordFaceVisit("m2", profile.id, "2026-12-01T11:30:00.000Z");
    expect(updated?.visitCount).toBe(2);
    expect(updated?.lastVisited).toBe("2026-12-01T11:30:00.000Z");

    const remaining = deleteFaceProfile("m2", profile.id);
    expect(remaining).toHaveLength(0);
  });

  it("enforces per-customer greeting cooldown", () => {
    const cooldownMap = new Map<string, number>();
    expect(shouldGreetCustomer(cooldownMap, "c1", 10_000, 20_000)).toBe(true);
    cooldownMap.set("c1", 10_000);
    expect(shouldGreetCustomer(cooldownMap, "c1", 25_000, 20_000)).toBe(false);
    expect(shouldGreetCustomer(cooldownMap, "c1", 30_000, 20_000)).toBe(true);
    expect(shouldGreetCustomer(cooldownMap, "c2", 12_000, 20_000)).toBe(true);
  });
});
