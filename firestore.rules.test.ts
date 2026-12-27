/*
 * Firestore security rules verification spec for YouKnowBall v69.
 * Documents the adversarial payloads enforced by firestore.rules.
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
  { name: "oversized album array", path: "/users/alice", op: "update", albumLen: 701, expect: "PERMISSION_DENIED" },
  { name: "poisoned document id", path: "/users/bad!id$here", op: "create", expect: "PERMISSION_DENIED" },
  { name: "immutable boardId mutation", path: "/leaderboards/solo-best/entries/alice", op: "update", boardId: "hol-best", expect: "PERMISSION_DENIED" },
  { name: "out-of-bounds krillion score", path: "/leaderboards/kr-2026-12-26/entries/alice", op: "create", score: 999, expect: "PERMISSION_DENIED" },
  { name: "out-of-bounds gauntlet score", path: "/leaderboards/gauntlet-2026-12-26/entries/alice", op: "create", score: 750, expect: "PERMISSION_DENIED" },
  { name: "out-of-bounds connect score", path: "/leaderboards/connect-2026-12-26/entries/alice", op: "create", score: 120, expect: "PERMISSION_DENIED" },
  { name: "out-of-bounds timeline score", path: "/leaderboards/timeline-2026-12-26/entries/alice", op: "create", score: 650, expect: "PERMISSION_DENIED" },
  { name: "league code list enumeration", path: "/leagueCodes", op: "list", actor: "alice", expect: "PERMISSION_DENIED" },
  { name: "non-member league scores read", path: "/leagues/lg_abc/scores", op: "list", actor: "mallory", expect: "PERMISSION_DENIED" },
  { name: "non-owner league rename", path: "/leagues/lg_abc", op: "update", actor: "bob", expect: "PERMISSION_DENIED" },
  { name: "self-accept own H2H challenge", path: "/leagues/lg_abc/challenges/ch_1", op: "update", actor: "alice", creatorUid: "alice", expect: "PERMISSION_DENIED" },
  { name: "forged H2H winnerUid", path: "/leagues/lg_abc/challenges/ch_1", op: "update", creatorScore: 80, opponentScore: 60, winnerUid: "opponent", expect: "PERMISSION_DENIED" },
  { name: "non-member league challenges list", path: "/leagues/lg_abc/challenges", op: "list", actor: "mallory", expect: "PERMISSION_DENIED" },
];
