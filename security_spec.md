# Security Specification (Payload-First TDD)

## 1. Data Invariants
1. **Default Deny**: Any unmatched path is denied read and write access.
2. **Verified Admin Only Mutations**: Only a signed-in user with `email_verified == true` and matching bootstrapped admin email (`visiostud8@gmail.com`) or existence in `/admins/{uid}` may write editorial content (`siteProfile`, `affiliateLinks`, `projects`, `socialLinks`).
3. **Public Read Filtering**: Unauthenticated visitors may only read published items (`resource.data.published == true`) on `affiliateLinks`, `projects`, and `socialLinks`, and only document `main` on `siteProfile`.
4. **PII Isolation (`newsletterSubscribers`)**: Public visitors may only `create` a valid subscriber document with server `request.time`. Public `get`, `list`, `update`, and `delete` are forbidden. Only verified admins may `get`, `list`, and `delete` subscribers.
5. **Strict Schema & Bounds**: Every write validates required/allowed keys (`hasAll` + `hasOnly` on create, `affectedKeys().hasOnly(...)` on update), types, string lengths, list caps, HTTPS-only external links, and server timestamps (`request.time`).
6. **Immutability**: `ownerId` and `createdAt` cannot change on update.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/affiliateLinks/link-1` -> DENIED (not admin).
2. Signed-in non-admin user updating `/siteProfile/main` -> DENIED (not admin).
3. Email spoofing: `email == 'visiostud8@gmail.com'` with `email_verified == false` -> DENIED.
4. Shadow field injection: adding `isVerified: true` on `/affiliateLinks/link-1` create -> DENIED (`hasOnly`).
5. Invalid URL scheme: `url: "javascript:alert(1)"` on `/affiliateLinks/link-1` -> DENIED (HTTPS pattern).
6. Oversized ID poisoning: document ID of 1500 characters -> DENIED (`isValidId`).
7. Oversized field / Denial of Wallet: `description` > 360 chars on `/affiliateLinks` -> DENIED.
8. Client timestamp forgery: `createdAt` != `request.time` on `/newsletterSubscribers` -> DENIED.
9. Public read scraping of `/newsletterSubscribers` (get or list) -> DENIED (PII isolation).
10. Unfiltered public list query attempting to fetch unpublished `affiliateLinks` (`published == false`) -> DENIED (`resource.data.published == true`).
11. Immutable field tampering: changing `createdAt` or `ownerId` on `/projects/{id}` update -> DENIED.
12. Privilege escalation: writing own UID into `/admins/{uid}` -> DENIED (`allow write: if false`).
