/*
 * Firestore security rules verification spec for YouKnowBall.
 * Documents the 12 adversarial payloads enforced by firestore.rules.
 */
export const DIRTY_DOZEN = [
  { name: "unauth user profile write", path: "/users/alice", op: "create", expect: "PERMISSION_DENIED" },
  { name: "cross-user profile read", path: "/users/bob", op: "get", actor: "alice", expect: "PERMISSION_DENIED" },
  { name: "user collection list scrape", path: "/users", op: "list", actor: "alice", expect: "PERMISSION_DENIED" },
  { name: "shadow field injection", path: "/users/alice", op: "create", extra: { isAdmin: true }, expect: "PERMISSION_DENIED" },
  { name: "unverified email leaderboard write", path: "/leaderboards/solo-best/entries/alice", op: "create", emailVerified: false, expect: "PERMISSION_DENIED" },
  { name: "uid spoofing on leaderboard", path: "/leaderboards/solo-best/entries/alice", op: "create", payloadUid: "bob", expect: "PERMISSION_DENIED" },
  { name: "forged createdAt timestamp", path: "/leaderboards/solo-best/entries/alice", op: "create", createdAt: "2020-01-01", expect: "PERMISSION_DENIED" },
  { name: "oversized displayName", path: "/leaderboards/solo-best/entries/alice", op: "create", displayNameLen: 40, expect: "PERMISSION_DENIED" },
  { name: "oversized album array", path: "/users/alice", op: "update", albumLen: 401, expect: "PERMISSION_DENIED" },
  { name: "poisoned document id", path: "/users/bad!id$here", op: "create", expect: "PERMISSION_DENIED" },
  { name: "immutable boardId mutation", path: "/leaderboards/solo-best/entries/alice", op: "update", boardId: "hol-best", expect: "PERMISSION_DENIED" },
  { name: "out-of-bounds krillion score", path: "/leaderboards/kr-2026-12-26/entries/alice", op: "create", score: 999, expect: "PERMISSION_DENIED" },
];
