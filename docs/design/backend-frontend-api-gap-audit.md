# Backend Frontend API Gap Audit

## Phase B1 Avatar Upload Contract

Status: gap confirmed.

The frontend can read and patch `avatar_url` through `GET/PATCH /api/v1/profiles/me`, but no documented backend contract currently provides a safe avatar image upload flow. Phase B1 therefore keeps avatar upload disabled in the account menu and displays the existing avatar URL only when the profile/auth data already contains one.

Required backend contract before enabling upload:

- Avatar upload endpoint with Supabase Auth protection.
- Maximum file size and MIME allowlist.
- Storage target, signed URL behavior, and retention rules.
- Validation and moderation expectations for image content.
- `profile.avatar_url` update semantics and error responses.

Security note: Phase B1 does not store raw image data, object storage secrets, signed upload URLs, or credential material in browser storage.

## Phase B1 Backend Health Contract

Status: usable public contract.

The app shell status indicator uses the documented public `GET /health` endpoint at the backend root derived from `VITE_API_URL`. Frontend calls still go through the shared API client instance; Phase B1 does not introduce a separate fetch or Axios client.
