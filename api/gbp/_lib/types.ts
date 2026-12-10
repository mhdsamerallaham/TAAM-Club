export type GbpReplyStatus =
  | 'draft'
  | 'approved'
  | 'sent'
  | 'rejected'
  | 'error'
  | 'needs_review';

export type GbpReplyMode = 'auto' | 'manual' | 'dry_run';
export type GbpSortOrder = 'newest' | 'rating_desc' | 'rating_asc';
export type GbpProviderName = 'gemini' | 'claude';

export interface GbpSettings {
  id: number;
  daily_limit: number;
  auto_send_min_stars: number;
  dry_run: boolean;
  is_paused: boolean;
  use_mock: boolean;
  reply_to_star_only: boolean;
  lookback_days: number;
  sort_order: GbpSortOrder;
  retention_days: number;
  reply_provider: GbpProviderName;
  brand_name: string;
  brand_intro: string;
  brand_tone: string;
  signature: string;
  contact_whatsapp: string;
  contact_email: string;
  allow_complimentary_invite: boolean;
  use_reviewer_first_name: boolean;
  languages: string[];
  forbidden_phrases: string[];
  example_replies: string[];
  updated_by: string | null;
  updated_at: string;
}

export interface GbpOAuthPublic {
  status: 'disconnected' | 'connected' | 'expired' | 'error';
  connected_email: string | null;
  account_id: string | null;
  location_id: string | null;
  location_title: string | null;
  token_expires_at: string | null;
  last_error: string | null;
  updated_at: string | null;
}

export interface GbpReview {
  reviewId: string;
  reviewName: string; // accounts/{a}/locations/{l}/reviews/{r}
  reviewerName: string;
  starRating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  createTime: string; // ISO
  updateTime?: string;
  hasReply: boolean;
  existingReplyComment?: string | null;
  replyState?: string | null;
  policyViolation?: string | null;
  isSuspendedOrFlagged?: boolean;
}

export interface GbpReviewReplyRecord {
  id: string;
  review_id: string;
  review_name: string | null;
  star_rating: number;
  detected_lang: string;
  reviewer_first_name: string | null;
  comment_excerpt: string | null;
  review_create_time: string | null;
  generated_reply: string | null;
  status: GbpReplyStatus;
  mode: GbpReplyMode;
  sent_at: string | null;
  google_reply_state: string | null;
  policy_violation: string | null;
  provider: string | null;
  model: string | null;
  latency_ms: number | null;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface GbpRunLog {
  id: string;
  trigger_source: 'cron' | 'manual';
  triggered_by: string;
  dry_run: boolean;
  used_mock: boolean;
  fetched_count: number;
  unreplied_count: number;
  processed_count: number;
  sent_count: number;
  draft_count: number;
  needs_review_count: number;
  error_count: number;
  status: 'ok' | 'paused' | 'disconnected' | 'limit_reached' | 'error';
  summary_message: string | null;
  started_at: string;
  finished_at: string;
}

export interface GbpAccountInfo {
  accountId: string;
  accountName: string;
  type: string;
}

export interface GbpLocationInfo {
  locationId: string;
  title: string;
  storeCode?: string;
  address?: string;
}

export interface GoogleReviewsClient {
  readonly isMock: boolean;
  listReviews(accountId: string, locationId: string, maxPages?: number): Promise<GbpReview[]>;
  updateReply(reviewName: string, comment: string): Promise<{
    replyState: string;
    policyViolation?: string | null;
  }>;
  listAccounts(): Promise<GbpAccountInfo[]>;
  listLocations(accountId: string): Promise<GbpLocationInfo[]>;
}

export interface ReplyGenerationInput {
  review: GbpReview;
  detectedLang: 'tr' | 'en' | 'ar';
  reviewerFirstName: string | null;
  settings: GbpSettings;
  recentReplies?: string[];
}

export interface ReplyGenerationOutput {
  reply: string;
  provider: string;
  model: string;
  latencyMs: number;
}

export interface ReplyGenerator {
  generate(input: ReplyGenerationInput): Promise<ReplyGenerationOutput>;
}
