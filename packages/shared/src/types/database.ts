export interface Profile {
  id: string;
  display_name: string;
  avatar_url: string | null;
  relationship_id: string | null;
  onboarding_completed: boolean;
  pulse_reminder_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface Relationship {
  id: string;
  partner_1_id: string;
  partner_2_id: string | null;
  invite_code: string;
  streak_count: number;
  streak_last_date: string | null;
  streak_freeze_available: boolean;
  anniversary_date: string | null;
  cover_photo_url: string | null;
  created_at: string;
}
