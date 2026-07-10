# Contract: Profile Onboarding Workflow

## Navigation Contract

### `/onboarding`

Protected route for authenticated users who do not yet have a profile.

Rules:

- User must be authenticated.
- Route must wait for auth readiness before rendering.
- Route must bypass the profile-existence redirect check.
- If profile exists, implementation may redirect to dashboard to avoid repeated onboarding.
- If profile is missing, render the onboarding wizard.

### Other protected routes

Rules:

- Wait for auth readiness.
- Check `GET /api/v1/profiles/me`.
- Render children when profile exists.
- Redirect to `/onboarding` when profile returns 404.
- Redirect to login only when auth state is unauthenticated or an auth-specific failure requires it.

## API Contract

All calls go through `src/web/src/lib/api-client.ts` via feature API helpers.

### Get current profile

```http
GET /api/v1/profiles/me
Authorization: Bearer <access_token>
```

Expected frontend handling:

| Status | Meaning | UI behavior |
| --- | --- | --- |
| `200` | Profile exists | Render protected route or profile details. |
| `404` | Authenticated user has no profile | Redirect to `/onboarding`; do not auto-create. |
| `401` | Invalid or absent auth token | Use existing auth handling, not onboarding. |
| `5xx` | Backend error | Show route-level loading/error state, do not create profile. |

### Create current profile

```http
POST /api/v1/profiles/me
Authorization: Bearer <access_token>
Content-Type: application/json
```

Request body:

```json
{
  "full_name": "Ada Lovelace",
  "email": "ada@example.com",
  "avatar_url": "optional-supported-url-or-data-url",
  "risk_level": "medium",
  "investment_goal": "Build a balanced long-term portfolio",
  "onboarding_completed": true,
  "user_state": "active"
}
```

Payload rules:

- `full_name`, `risk_level`, `investment_goal`, and `onboarding_completed` are required.
- `avatar_url` is optional and must be omitted if the selected avatar representation is not supported by the backend.
- `email` should come from authenticated user state when available.
- `user_state` should use the backend-supported active state.

Expected response:

```json
{
  "id": "profile-id",
  "email": "ada@example.com",
  "full_name": "Ada Lovelace",
  "avatar_url": null,
  "risk_level": "medium",
  "investment_goal": "Build a balanced long-term portfolio",
  "onboarding_completed": true,
  "user_state": "active",
  "updated_at": "2026-06-03T00:00:00Z"
}
```

Frontend behavior after success:

- Normalize snake_case fields into the `Profile` domain model.
- Invalidate or refetch the current profile query.
- Redirect to dashboard.
- Prevent duplicate submissions while the create request is in flight.

## Removed Legacy Contract

This behavior must not exist:

```text
GET /profiles/me returns 404
frontend automatically sends POST /profiles/me with default profile data
```

Missing profile is a user onboarding state, not a silent creation trigger.

## Test Contract

Automated tests must prove:

- Profile 404 redirects to `/onboarding`.
- `/onboarding` does not loop on profile 404.
- Existing profile skips onboarding.
- `createProfile()` posts only after final confirmation.
- No profile create request is made during route guard 404 handling.
- Profile page no longer renders the legacy null `EmptyState`.
