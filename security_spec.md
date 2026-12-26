# YouKnowBall Firestore Security Spec (Phase 0)

## Data Invariants
1. **Default Deny**: Every unmatched path rejects all reads and writes.
2. **Private Profiles (`/users/{userId}`)**: Strictly owner-only `get`, `create`, `update`, and `delete`. No `list` access so users cannot scrape other players' profiles.
3. **Public Non-PII Leaderboards (`/leaderboards/{boardId}/entries/{userId}`)**: Public `get` and bounded `list` (`boardId` validated by strict regex); zero email addresses or private tokens allowed. Creates and updates require `email_verified == true` and `uid == request.auth.uid == userId`.
4. **Strict Keys & Types**: Every write calls `isValidUserProfile` or `isValidLeaderboardEntry`, checking `hasAll`/`hasOnly` on create, `affectedKeys().hasOnly(...)` on update, exact integer/list/string types, strict `.size()` bounds, and valid regex IDs.
5. **Immutable Fields & Server Timestamps**: `uid`, `boardId`, and `createdAt` cannot change on update; `createdAt` on create and `updatedAt` on create/update must equal `request.time`.
6. **Monotonic Score Guard (Anti-Regression & Anti-Spam)**: Leaderboard updates only accept valid score improvements (`score >= existing().score`) within realistic mode bounds.

## Dirty Dozen Adversarial Payloads
1. Unauthenticated write to `/users/alice` → `PERMISSION_DENIED`.
2. Alice reading Bob's private profile `/users/bob` → `PERMISSION_DENIED`.
3. Alice listing `/users` collection → `PERMISSION_DENIED`.
4. Shadow field injection (`isAdmin: true`) in `/users/alice` create → `PERMISSION_DENIED`.
5. Unverified email user writing to `/leaderboards/solo-best/entries/alice` → `PERMISSION_DENIED`.
6. UID spoofing (`uid: "bob"`) inside `/leaderboards/solo-best/entries/alice` → `PERMISSION_DENIED`.
7. Client-forged timestamp (`createdAt: 2020-01-01`) → `PERMISSION_DENIED`.
8. Oversized `displayName` (> 24 chars) on leaderboard entry → `PERMISSION_DENIED`.
9. Oversized `album` array (> 400 items) on user profile → `PERMISSION_DENIED`.
10. Poisoned document ID (`../../bad!id`) exceeding regex/size → `PERMISSION_DENIED`.
11. Mutating immutable `boardId` or `createdAt` during leaderboard update → `PERMISSION_DENIED`.
12. Out-of-bounds score (`score: 99999999`) or negative score (`score: -10`) → `PERMISSION_DENIED`.
