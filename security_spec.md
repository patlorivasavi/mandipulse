# MandiPulse Firestore Security Specification

## 1. Data Invariants
1. Every document ID matches `^[a-zA-Z0-9_\-]+$` and has length `<= 128`.
2. Users cannot self-assign `admin` or escalate their own `role` during registration or profile updates.
3. PII (`email`) in `/users/{userId}` is readable only by the owning user (`request.auth.uid == userId`) or a verified administrator (`isAdmin()`).
4. Timestamps (`createdAt`, `updatedAt`) are strictly validated against `request.time`.
5. `ownerId` and `createdAt` are immutable on updates.
6. Terminal shipment status (`Delivered`) blocks further non-admin updates.
7. All `list` queries enforce `resource.data.ownerId == request.auth.uid` (or `isAdmin()` / explicit authorized operational role check on non-PII operational collections).
8. Strict key allowlists (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` on update) block shadow fields.

## 2. The Dirty Dozen Adversarial Payloads
1. **Role Escalation on Create**: `{ uid: "u1", role: "admin", ... }` submitted by non-admin -> `PERMISSION_DENIED`.
2. **Role Escalation on Update**: `{ role: "admin", updatedAt: request.time }` on own `/users/u1` -> `PERMISSION_DENIED`.
3. **Cross-User PII Read**: User `u2` calls `get(/users/u1)` -> `PERMISSION_DENIED`.
4. **Shadow Ghost Field on Crop Create**: `{ ...validCrop, isVerified: true }` -> `PERMISSION_DENIED`.
5. **Owner Spoofing on Crop Create**: `{ ...validCrop, ownerId: "other-uid" }` -> `PERMISSION_DENIED`.
6. **Junk Document ID Poisoning**: Creating `/crops/a*1500` -> `PERMISSION_DENIED`.
7. **Unverified Admin Email Spoof**: Token has `email: "patlorivasavi6@gmail.com"`, `email_verified: false` -> `PERMISSION_DENIED`.
8. **Blanket User List Scrape**: Non-admin runs `list` on `/users` -> `PERMISSION_DENIED`.
9. **Client Timestamp Forgery**: `{ ...validCrop, createdAt: "2020-01-01T00:00:00Z" }` -> `PERMISSION_DENIED`.
10. **Delivered Shipment Tampering**: Non-admin updates shipment whose `status == "Delivered"` -> `PERMISSION_DENIED`.
11. **Oversized AI Question**: `{ question: "x".repeat(5000) }` -> `PERMISSION_DENIED`.
12. **Immutable Owner Rewrite**: Updating `ownerId` on an existing `/crops/{cropId}` -> `PERMISSION_DENIED`.
