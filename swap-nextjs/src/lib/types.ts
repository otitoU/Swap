// ── Profile ──

export interface Profile {
  uid: string;
  email: string;
  display_name: string | null;
  photo_url: string | null;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  city: string | null;
  timezone: string | null;
  skills_to_offer: string | null;
  services_needed: string | null;
  dm_open: boolean;
  email_updates: boolean;
  show_city: boolean;
  account_type: string;
  website: string | null;
  created_at: string;
  updated_at: string | null;
  average_rating: number;
  review_count: number;
}

export interface ProfileCreate {
  uid: string;
  email: string;
  display_name?: string;
  photo_url?: string;
  full_name?: string;
  username?: string;
  bio?: string;
  city?: string;
  timezone?: string;
  skills_to_offer?: string;
  services_needed?: string;
  dm_open?: boolean;
  email_updates?: boolean;
  show_city?: boolean;
  account_type?: string;
  website?: string;
}

export interface ProfileUpdate {
  display_name?: string;
  photo_url?: string;
  full_name?: string;
  username?: string;
  bio?: string;
  city?: string;
  timezone?: string;
  skills_to_offer?: string;
  services_needed?: string;
  dm_open?: boolean;
  email_updates?: boolean;
  show_city?: boolean;
  account_type?: string;
  website?: string;
}

export interface ProfileSearchResult {
  uid: string;
  email: string;
  display_name: string | null;
  photo_url: string | null;
  full_name: string | null;
  username: string | null;
  bio: string | null;
  city: string | null;
  timezone: string | null;
  skills_to_offer: string | null;
  services_needed: string | null;
  dm_open: boolean | null;
  show_city: boolean | null;
  swap_credits: number;
  swaps_completed: number;
  average_rating: number;
  review_count: number;
  score: number;
}

export interface ReciprocalMatchResult extends ProfileSearchResult {
  reciprocal_score: number;
  offer_match_score: number;
  need_match_score: number;
}

// ── Skill ──

export interface SkillCreate {
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimated_hours?: number;
  delivery?: string;
  tags?: string[];
  deliverables?: string[];
  swap_for?: string;
}

export interface SkillUpdate {
  title?: string;
  description?: string;
  category?: string;
  difficulty?: string;
  estimated_hours?: number;
  delivery?: string;
  tags?: string[];
  deliverables?: string[];
  swap_for?: string;
}

export interface Skill {
  id: string;
  posted_by: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimated_hours: number;
  delivery: string;
  tags: string[];
  deliverables: string[];
  swap_for: string | null;
  created_at: string;
  updated_at: string;
}

export interface SkillSearchResult {
  id: string;
  skill_id: string;
  posted_by: string;
  title: string;
  description: string;
  category: string;
  difficulty: string;
  estimated_hours: number;
  delivery: string;
  tags: string[];
  deliverables: string[];
  poster_name: string;
  poster_city: string;
  poster_swap_credits: number;
  poster_average_rating: number;
  poster_review_count: number;
  poster_account_type: string;
  poster_photo_url: string;
  swap_for: string;
  score: number;
}

// ── Swap Request ──

export type SwapRequestStatus = "pending" | "accepted" | "declined" | "cancelled" | "completed";
export type SwapType = "direct" | "indirect";

export interface SwapRequestCreate {
  recipient_uid: string;
  requester_offer?: string;
  requester_need: string;
  message?: string;
  requester_offer_skill_id?: string;
  requester_need_skill_id?: string;
  swap_type?: SwapType;
  points_offered?: number;
}

export interface SwapParticipant {
  uid: string;
  display_name: string | null;
  photo_url: string | null;
  email: string | null;
  skills_to_offer: string | null;
  services_needed: string | null;
}

export interface SwapRequest {
  id: string;
  requester_uid: string;
  recipient_uid: string;
  status: SwapRequestStatus;
  swap_type: SwapType;
  requester_offer: string | null;
  requester_need: string;
  points_offered: number | null;
  points_reserved: number | null;
  message: string | null;
  created_at: string;
  updated_at: string;
  responded_at: string | null;
  conversation_id: string | null;
  requester_profile: SwapParticipant | null;
  recipient_profile: SwapParticipant | null;
  requester_confirmed: boolean;
  recipient_confirmed: boolean;
  requester_offer_skill_id: string | null;
  requester_need_skill_id: string | null;
}

// ── Messaging ──

export type MessageType = "text" | "system";
export type ConversationStatus = "active" | "blocked" | "archived";

export interface Message {
  id: string;
  conversation_id: string;
  sender_uid: string;
  content: string;
  sent_at: string;
  delivered_at: string | null;
  read_at: string | null;
  read_by: string[];
  type: MessageType;
  attachment_url: string | null;
  attachment_filename: string | null;
}

export interface LastMessage {
  content: string;
  sender_uid: string;
  sent_at: string;
}

export interface OtherParticipant {
  uid: string;
  display_name: string | null;
  photo_url: string | null;
  skills_to_offer: string | null;
}

export interface Conversation {
  id: string;
  participant_uids: string[];
  swap_request_id: string;
  created_at: string;
  updated_at: string;
  last_message: LastMessage | null;
  unread_count: number;
  status: ConversationStatus;
  other_participant: OtherParticipant | null;
}

export interface ConversationListResponse {
  conversations: Conversation[];
  total: number;
  has_more: boolean;
}

// ── Points ──

export type PointsTransactionType = "earned" | "spent";
export type PointsTransactionReason =
  | "swap_completed"
  | "priority_boost"
  | "request_without_reciprocity"
  | "bonus"
  | "indirect_swap_reserved"
  | "indirect_swap_refund";
export type SkillLevel = "beginner" | "intermediate" | "advanced";

export interface PointsBalance {
  uid: string;
  points: number;
  credits: number;
  total_swaps_completed: number;
}

export interface PointsTransaction {
  id: string;
  uid: string;
  type: PointsTransactionType;
  reason: PointsTransactionReason;
  points: number;
  credits: number;
  description: string;
  swap_request_id: string | null;
  created_at: string;
}

// ── Reviews ──

export interface ReviewCreate {
  swap_request_id: string;
  rating: number;
  review_text?: string;
}

export interface Review {
  id: string;
  swap_request_id: string;
  reviewer_uid: string;
  reviewed_uid: string;
  rating: number;
  review_text: string | null;
  skill_exchanged: string | null;
  hours_exchanged: number | null;
  created_at: string;
  reviewer_name: string | null;
  reviewer_photo: string | null;
}

export interface ReviewListResponse {
  reviews: Review[];
  total: number;
  average_rating: number;
}

// ── Notifications ──

export interface Notification {
  id: string;
  uid: string;
  type: string;
  title: string;
  body: string;
  data: Record<string, string> | null;
  read: boolean;
  created_at: string;
}

// ── Search ──

export interface SkillRecommendation {
  skill: string;
  score: number;
  reason: string;
}

// ── Moderation ──

export type ReportReason = "spam" | "harassment" | "inappropriate_content" | "scam" | "other";
