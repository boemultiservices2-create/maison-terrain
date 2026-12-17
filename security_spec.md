# Security Specification — MAISON TERRAIN

## 1. Data Invariants
1. `storefront/published` is publicly readable (`get`) by storefront visitors, while `storefront/draft` is readable only by verified store admins. Both can only be written by verified admins.
2. `products/{productId}` is publicly readable (`get`, `list`), and writable only by verified admins with strict schema, numeric bounds (`price > 0`, `stock >= 0`), and array length limits.
3. `orders/{orderId}` can only be created by verified signed-in users where `userId == request.auth.uid`, initial `status == 'confirmed'`, and server timestamps (`createdAt == request.time`, `updatedAt == request.time`). Reading and listing orders is restricted to the order owner (`resource.data.userId == request.auth.uid`) or a verified admin.
4. `users/{userId}/private/profile` isolates all PII (`email`, `phone`, `address`) so only the owning user (`request.auth.uid == userId`) or a verified admin can read or write it.
5. `newsletter/{subId}` requires verified sign-in, matching `userId == request.auth.uid`, valid email bounds, and server timestamp; only admins can list subscribers.

## 2. Dirty Dozen Payloads (Must All Return PERMISSION_DENIED)
1. Unauthenticated write to `storefront/published`.
2. Non-admin signed-in user reading `storefront/draft`.
3. Non-admin signed-in user creating a product in `products/prod_hack`.
4. Admin creating a product with a ghost field (`isVerified: true`).
5. Unverified email admin token spoofing `boemultiservices2@gmail.com` with `email_verified: false`.
6. Signed-in user creating an order with `userId` belonging to another user.
7. Signed-in user creating an order with pre-approved `status: "shipped"`.
8. Signed-in user creating an order with backdated client `createdAt`.
9. Non-owner reading `/orders/{otherOrderId}` or listing all orders without `userId == auth.uid`.
10. Non-owner reading `/users/victimUid/private/profile`.
11. Injecting a 2KB oversized ID into `/products/<2KB_ID>`.
12. Creating a product with negative price (`price: -10`) or negative stock (`stock: -5`).
