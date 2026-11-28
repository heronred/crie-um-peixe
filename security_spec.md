# Security Specification — BagreVivo Firestore Rules

## 1. Data Invariants
1. Every `/users/{userId}` document belongs strictly to `request.auth.uid == userId` and cannot be read or listed by other users.
2. Every `/pets/{petId}` document is keyed by its owner's UID (`petId == request.auth.uid` and `ownerId == request.auth.uid`). No user can read, list, create, update, or delete another user's catfish.
3. Every `/pets/{petId}/interactions/{interactionId}` document requires an existing parent `/pets/{petId}` owned by `request.auth.uid`, and `ownerId == request.auth.uid` and `petId == petId`.
4. All vital stats (`hunger`, `thirst`, `fun`, `affection`, `energy`) are strictly bounded between `0` and `100`.
5. `stage` can only be `'filhote'`, `'jovem'`, or `'adulto'`, and stage transitions must match XP thresholds (`jovem` >= 100, `adulto` >= 350).
6. Immutable fields (`ownerId`, `uid`, `createdAt`, `petId`) can never be changed after creation.
7. All `createdAt` and `updatedAt` fields must strictly equal `request.time`.

## 2. The "Dirty Dozen" Attack Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/pets/{petId}`**: `request.auth == null` -> Denied by `isVerifiedOrAnonymous()`.
2. **Cross-user read on `/pets/{otherUid}`**: `request.auth.uid != petId` -> Denied by `isOwner(petId)`.
3. **Collection-wide scraping (`list` on `/pets`)**: Attempting to query `/pets` without `where('ownerId', '==', uid)` -> Denied (`allow list: if isVerifiedOrAnonymous() && resource.data.ownerId == request.auth.uid`).
4. **Identity Spoofing on create**: Creating `/pets/{myUid}` with `ownerId: "victimUid"` -> Denied by `data.ownerId == request.auth.uid`.
5. **Shadow / Ghost Field Injection on create**: Creating `/pets/{myUid}` with extra key `isAdmin: true` -> Denied by `data.keys().hasOnly(...)`.
6. **Shadow Field Update**: Updating `/pets/{myUid}` with extra key `bonusGold: 9999` -> Denied by `affectedKeys().hasOnly(...)`.
7. **Out-of-bounds Stat Poisoning**: Setting `hunger: 999` or `energy: -50` -> Denied by `isStat(data.hunger)`.
8. **Stage Skipping**: Updating `stage: 'adulto'` while `xp: 10` -> Denied by `isValidStageForXp(data.stage, data.xp)`.
9. **Client Timestamp Forgery**: Setting `updatedAt` to a client-chosen past/future date instead of `request.time` -> Denied by `data.updatedAt == request.time`.
10. **Immutable Field Mutation**: Updating `createdAt` or `ownerId` on an existing `/pets/{myUid}` -> Denied by `incoming().createdAt == existing().createdAt` and `incoming().ownerId == existing().ownerId`.
11. **Oversized String / Path ID Poisoning**: Creating `/pets/{myUid}` with `name` of 500 characters or `interactionId` containing `/` or >128 chars -> Denied by `name.size() <= 24` and `isValidId()`.
12. **Orphaned Interaction Write**: Writing to `/pets/{otherUid}/interactions/{id}` -> Denied by Master Gate `get(/databases/$(database)/documents/pets/$(petId)).data.ownerId == request.auth.uid`.
