---
name: migration-checklist
description: Migration checklist for moving from SQLite to MongoDB
metadata:
  type: project
---

# Migration Checklist: SQLite to MongoDB

## Phase 1: Preparation & Schema Design
- [ ] Define MongoDB Document Schemas:
    - `settings`: { _id: string, value: any }
    - `api_keys`: { _id: ObjectId, platform: string, label: string, encrypted_key: string, iv: string, auth_tag: string, status: string, enabled: boolean, created_at: Date, last_checked_at: Date, base_url: string }
    - `models`: { _id: ObjectId, platform: string, model_id: string, display_name: string, intelligence_rank: number, speed_rank: number, size_label: string, rpm_limit: number, rpd_limit: number, tpm_limit: number, tpd_limit: number, monthly_token_budget: string, context_window: number, enabled: boolean, supports_vision: boolean, key_id: ObjectId }
    - `requests`: { _id: ObjectId, platform: string, model_id: string, key_id: ObjectId, status: string, input_tokens: number, output_tokens: number, latency_ms: number, ttfb_ms: number, error: string, created_at: Date, requested_model: string }
    - `profiles`: { _id: ObjectId, name: string, emoji: string, color: string, type: string, is_favorite: boolean, sort_order: number, auto_sort: string, layout_config: string, created_at: Date }
    - `profile_models`: { _id: ObjectId, profile_id: ObjectId, model_db_id: ObjectId, priority: number, enabled: boolean }
    - `users`: { _id: ObjectId, email: string, password_hash: string, created_at: Date }
    - `sessions`: { _id: ObjectId, token_hash: string, user_id: ObjectId, expires_at_ms: number, created_at: Date }
    - `rate_limit_usage`, `rate_limit_cooldowns`, `fallback_config`, `provider_quota_state`, `provider_quota_observations`
- [ ] Design indexes for each collection.

## Phase 2: Core Infrastructure
- [ ] Implement MongoDB Connection Manager in `server/src/db/index.ts`.
- [ ] Update `server/src/db/types.ts` with MongoDB-compatible interfaces (Async).
- [ ] Update environment configuration to use `MONGODB_URI`.

## Phase 3: Migration & Refactoring
- [ ] Update all 56+ modules currently using synchronous SQLite calls to use async MongoDB driver calls.
- [ ] Refactor encryption handling (`crypto.ts`) to work with stored MongoDB documents.
- [ ] Remove `better-sqlite3`, `@types/better-sqlite3`, and all SQLite-specific adapter files.

## Phase 4: Testing & Verification
- [ ] Verify server startup and core API routes.
- [ ] Run test suite.
- [ ] Final testing in `mongo-db-uri` branch.
