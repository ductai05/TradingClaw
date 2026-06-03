# Data Model: Profile Onboarding Workflow

## Profile

Frontend domain model returned by `GET /api/v1/profiles/me` and `POST /api/v1/profiles/me`.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `id` | `string` | yes | Existing profile identifier. |
| `email` | `string` | yes | Usually sourced from authenticated user or backend profile. |
| `fullName` | `string` | yes | Maps from `full_name`. |
| `avatarUrl` | `string \| null` | no | Maps from `avatar_url`. May be omitted during onboarding if upload persistence is not supported. |
| `riskLevel` | `"low" \| "medium" \| "high" \| null` | yes after onboarding | Maps from `risk_level`. UI labels are Conservative, Balanced, Aggressive. |
| `investmentGoal` | `string \| null` | yes after onboarding | Maps from `investment_goal`. |
| `onboardingCompleted` | `boolean` | yes after onboarding | Maps from `onboarding_completed`. Created profiles send `true`. |
| `userState` | `string \| null` | yes after onboarding | Maps from `user_state`. Created profiles use the backend-supported active state. |
| `updatedAt` | `string \| null` | no | Maps from `updated_at`. |

## ProfileCreateInput

Frontend form data used by `createProfile()`.

| Field | Type | Required | Validation |
| --- | --- | --- | --- |
| `fullName` | `string` | yes | Trimmed, 2 to 80 characters. |
| `email` | `string` | preferred | From auth/session when available. Do not ask user to re-enter unless backend requires it. |
| `avatarUrl` | `string` | no | Data URL or existing supported avatar URL. Omit when unsupported. |
| `riskLevel` | `"low" \| "medium" \| "high"` | yes | Selected through risk cards. |
| `investmentGoal` | `string` | yes | Trimmed, 3 to 240 characters or predefined option. |
| `onboardingCompleted` | `true` | yes | Always true on successful onboarding creation. |
| `userState` | `string` | yes | Use active backend state supported by existing contract. |

## OnboardingDraft

Client-only wizard state.

| Field | Type | Required | Notes |
| --- | --- | --- | --- |
| `fullName` | `string` | yes for submit | Step 1. |
| `avatarFile` | `File \| null` | no | Step 2 local preview source. |
| `avatarPreviewUrl` | `string \| null` | no | Object URL or data URL used for circular preview. |
| `riskLevel` | `"low" \| "medium" \| "high" \| null` | yes for submit | Step 3. |
| `investmentGoal` | `string` | yes for submit | Step 4. |
| `currentStep` | `1 \| 2 \| 3 \| 4 \| 5` | yes | Stepper state. |
| `isSubmitting` | `boolean` | yes | Prevents duplicate create requests. |

## RiskOption

| Field | Type | Notes |
| --- | --- | --- |
| `value` | `"low" \| "medium" \| "high"` | API value. |
| `label` | `string` | Conservative, Balanced, Aggressive. |
| `description` | `string` | Short UI copy for the visual card. |
| `icon` | `LucideIcon` | Use an existing lucide icon. |

## State Transitions

1. `auth_restoring` to `profile_checking` once auth is ready and user is authenticated.
2. `profile_checking` to `protected_ready` when profile exists.
3. `profile_checking` to `needs_onboarding` when profile request returns 404.
4. `needs_onboarding` to `onboarding_editing` when `/onboarding` renders.
5. `onboarding_editing` to `onboarding_submitting` on review submit.
6. `onboarding_submitting` to `protected_ready` after profile create succeeds and profile cache is invalidated.

## Validation Rules

- Do not create a profile while `GET /profiles/me` is still loading.
- Do not create a profile on route guard 404.
- Do not submit the onboarding form without full name, risk level, and investment goal.
- Do not redirect `/onboarding` back to itself on profile 404.
- Do not sign out the user for profile 404.
