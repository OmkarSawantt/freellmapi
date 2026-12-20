---
name: mongodb-schema-design
description: MongoDB collection designs for the migration from SQLite
metadata:
  type: project
---

# MongoDB Schema Design

## Collections
- **models**: { _id: ObjectId, platform: string, model_id: string, display_name: string, intelligence_rank: number, speed_rank: number, size_label: string, rpm_limit: number, rpd_limit: number, tpm_limit: number, tpd_limit: number, monthly_token_budget: string, context_window: number, enabled: boolean, supports_vision: boolean, key_id: ObjectId }
  - Index: { platform: 1, model_id: 1 } (Unique)
- **api_keys**: { _id: ObjectId, platform: string, label: string, encrypted_key: string, iv: string, auth_tag: string, status: string, enabled: boolean, created_at: Date, last_checked_at: Date, base_url: string }
  - Index: { platform: 1 }
- **requests**: { _id: ObjectId, platform: string, model_id: string, key_id: ObjectId, status: string, input_tokens: number, output_tokens: number, latency_ms: number, ttfb_ms: number, error: string, created_at: Date, requested_model: string }
  - Indexes: { created_at: 1 }, { platform: 1 }, { key_id: 1 }
- **settings**: { _id: string, value: any }
  - Index: { _id: 1 } (Unique)
- **profiles**: { _id: ObjectId, name: string, emoji: string, color: string, type: string, is_favorite: boolean, sort_order: number, auto_sort: string, layout_config: string, created_at: Date }
- **profile_models**: { _id: ObjectId, profile_id: ObjectId, model_db_id: ObjectId, priority: number, enabled: boolean }
  - Index: { profile_id: 1, model_db_id: 1 } (Unique)
- **users**: { _id: ObjectId, email: string, password_hash: string, created_at: Date }
  - Index: { email: 1 } (Unique)
- **sessions**: { _id: ObjectId, token_hash: string, user_id: ObjectId, expires_at_ms: number, created_at: Date }
  - Index: { user_id: 1 }, { token_hash: 1 } (Unique)
- **rate_limit_usage**: { _id: ObjectId, platform: string, model_id: string, key_id: ObjectId, kind: string, tokens: number, created_at_ms: number, created_at: Date }
  - Index: { platform: 1, model_id: 1, key_id: 1, kind: 1, created_at_ms: 1 }
- **rate_limit_cooldowns**: { _id: ObjectId, platform: string, model_id: string, key_id: ObjectId, expires_at_ms: number, created_at: Date }
  - Index: { expires_at_ms: 1 }, { platform: 1, model_id: 1, key_id: 1 } (Unique)
- **fallback_config**: { _id: ObjectId, model_db_id: ObjectId, priority: number, enabled: boolean }
  - Index: { model_db_id: 1 } (Unique)
- **provider_quota_state**: { _id: ObjectId, platform: string, key_id: ObjectId, quota_pool_key: string, metric: string, limit_value: number, remaining_value: number, reset_at: Date, reset_strategy: string, source: string, confidence: number, notes: string, observed_at: Date, updated_at: Date }
  - Index: { platform: 1, key_id: 1, quota_pool_key: 1, metric: 1 } (Unique), { platform: 1, key_id: 1, updated_at: 1 }, { reset_at: 1 }
- **provider_quota_observations**: { _id: ObjectId, platform: string, key_id: ObjectId, provider_account_id: string, model_id: string, quota_pool_key: string, metric: string, status_code: number, limit_value: number, remaining_value: number, reset_at: Date, retry_after_ms: number, reset_strategy: string, source: string, confidence: number, notes: string, raw_json: string, endpoint: string, observed_at: Date, created_at: Date }
  - Indexes: { platform: 1, key_id: 1, observed_at: 1 }, { reset_at: 1 }
