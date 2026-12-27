# YouKnowBall Firestore Security Spec (v69)

## Data Invariants
1. **Default Deny**: Every unmatched path rejects all reads and writes.
2. **Private Profiles (`/users/{userId}`)**: Strictly owner-only `get`, `create`, `update`, and `delete`. No `list` access so users cannot scrape other players' profiles. Bounded `album` list max `700` for the 483-player men's roster; `trophies` list bounded to `40`.
3. **Public Non-PII Leaderboards (`/leaderboards/{boardId}/entries/{userId}`)**: Public `get` and bounded `list` (`boardId` validated by strict regex); zero email addresses or private tokens allowed. Bounds enforced per board (`kr-*` 0..700, `gauntlet-*` 0..500, `timeline-*` 0..500, `connect-*`/`br-best`/`draft-best` 0..100, `grid-best` 0..9, others 0..50000).
4. **Invite Code Lookup (`/leagueCodes/{code}`)**: Exact 6-char uppercase alphanumeric `get` for signed-in users only; `list` is forbidden so invite codes cannot be enumerated. Writes require verified ownership matching the referenced league document.
5. **Private Friend Leagues (`/leagues/{leagueId}`)**: `list` forbidden. `get` allowed only for the league owner or an existing member document under `members/{uid}`. Only the verified owner can update metadata or delete the league.
6. **Master Gate Members (`/leagues/{leagueId}/members/{userId}`)**: `get`/`list` strictly restricted to current league members or the owner. Users may create only their own membership doc when the parent league exists; users may leave (delete self) and owners may remove members.
7. **League Scores (`/leagues/{leagueId}/scores/{entryId}`)**: `get`/`list` strictly restricted to current league members or owner. `create`/`update` strictly restricted to verified members matching `request.auth.uid`, with server timestamps, bounded numeric scores (including optional `connect` 0..100 and `timeline` 0..500), and zero shadow fields.
8. **League H2H Challenges (`/leagues/{leagueId}/challenges/{challengeId}`)**: Protected by `isLeagueMember(leagueId)` Master Gate. Create requires `status == 'open'`, `creatorUid == request.auth.uid`, bounded score for mode (`cn`/`drf` 0..100, `tl`/`gnt` 0..500, `kr` 0..700), empty opponent fields. Update allows a single non-creator member to accept an open challenge and enforces mathematically consistent `winnerUid` (`opponentUid`, `creatorUid`, or `'tie'`).
9. **Strict Keys, Types & Timestamps**: Every write calls its dedicated `isValid*` helper checking `hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update, immutable `uid`/`boardId`/`leagueId`/`createdAt`, and `request.time`.

## Adversarial Test Payloads
1. Unauthenticated write to `/users/alice` → `PERMISSION_DENIED`.
2. Alice reading Bob's private profile `/users/bob` → `PERMISSION_DENIED`.
3. Alice listing `/users` collection → `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) in `/users/alice` create → `PERMISSION_DENIED`.
5. Unverified email user writing to `/leaderboards/solo-best/entries/alice` → `PERMISSION_DENIED`.
6. UID spoofing (`uid: "bob"`) inside `/leaderboards/solo-best/entries/alice` → `PERMISSION_DENIED`.
7. Client-forged timestamp (`createdAt: 2020-01-01`) → `PERMISSION_DENIED`.
8. Oversized `displayName` (> 24 chars) on leaderboard entry → `PERMISSION_DENIED`.
9. Oversized `album` array (> 700 items) on user profile → `PERMISSION_DENIED`.
10. Poisoned document ID (`bad!id$here`) exceeding regex/size → `PERMISSION_DENIED`.
11. Out-of-bounds Gauntlet score (`score: 750` on `gauntlet-2026-12-26`) → `PERMISSION_DENIED`.
12. Enumerating `/leagueCodes` via `list` → `PERMISSION_DENIED`.
13. Non-member reading `/leagues/lg_abc/scores` → `PERMISSION_DENIED`.
14. Non-owner updating `/leagues/lg_abc` metadata → `PERMISSION_DENIED`.
15. Member writing another member's score entry (`uid: "bob"`) → `PERMISSION_DENIED`.
16. Oversized `trophies` list (> 40 items) on user profile → `PERMISSION_DENIED`.
17. Out-of-bounds Connect score (`score: 120` on `connect-2026-12-26`) → `PERMISSION_DENIED`.
18. Self-accepting own H2H challenge (`creatorUid == opponentUid`) → `PERMISSION_DENIED`.
19. Forged H2H `winnerUid` not matching score comparison → `PERMISSION_DENIED`.
20. Non-member listing `/leagues/lg_abc/challenges` → `PERMISSION_DENIED`.
