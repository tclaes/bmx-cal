export interface EventType {
  id: string;
  name: string;
  color_code: string;
  /** Up to 4 characters shown on the type label. */
  short_code: string;
  /** False for a built-in type that still uses its design-token colors; true when drawn from `color_code`. */
  custom_color: boolean;
  team_id: string | null;
  created_at: string;
}

export interface Location {
  id: string;
  name: string;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  maps_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
  location: string;
  location_id: string | null;
  event_type_id: string | null;
  related_event_type_id: string | null;
  status: 'upcoming' | 'completed' | 'cancelled';
  registration_url: string | null;
  registration_opens: string | null;
  registration_deadline: string | null;
  registration_status: string | null;
  livestream_url: string | null;
  team_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface EventWithType extends Event {
  event_type: EventType | null;
}

export interface EventWithDetails extends Event {
  event_type: EventType | null;
  location_details: Location | null;
}

export interface ImportLog {
  id: string;
  filename: string;
  imported_by: string | null;
  imported_at: string;
  events_count: number;
  status: 'success' | 'partial' | 'failed';
  error_log: Array<{ row: number; error: string }>;
  created_at: string;
}

export interface Team {
  id: string;
  name: string;
  created_at: string;
}

export interface TeamManager {
  id: string;
  user_id: string;
  team_id: string;
  created_at: string;
  team?: Team;
  user_email?: string;
}

export interface TeamMember {
  id: string;
  user_id: string;
  team_id: string;
  created_at: string;
  team?: Team;
  user_email?: string;
}

export interface AdminUser {
  id: string;
  email: string;
  role: string;
  teams?: Team[];
  managedTeams?: Team[];
}

export interface CreateEventInput {
  title: string;
  description?: string | null;
  date: string;
  end_date?: string | null;
  start_time?: string | null;
  end_time?: string | null;
  location: string;
  location_id?: string | null;
  event_type_id?: string | null;
  related_event_type_id?: string | null;
  team_id?: string | null;
  status?: 'upcoming' | 'completed' | 'cancelled';
  registration_url?: string | null;
  registration_opens?: string | null;
  registration_deadline?: string | null;
  registration_status?: string | null;
}

export interface UpdateEventInput extends Partial<CreateEventInput> {
  id: string;
}

/** Existing event fields the import matcher needs. */
export interface ExistingEventLite {
  id: string;
  title: string;
  date: string;
  end_date: string | null;
  location: string;
  location_id: string | null;
}

export type MatchStatus = 'new' | 'duplicate' | 'doubt';

export interface EventMatch {
  status: MatchStatus;
  /** Best candidate first. Empty for `new`. */
  candidates: ExistingEventLite[];
}

/** What the user decided for a doubtful parsed event. `update` needs `matchId`. */
export interface ImportMatch extends EventMatch {
  decision?: 'update' | 'new';
  matchId?: string;
}

export interface ParsedEvent {
  title: string;
  description?: string;
  date: string;
  end_date?: string;
  start_time?: string;
  end_time?: string;
  location?: string;
  location_id?: string;
  /** Set at import time when the review chose "Skip": the event gets no location link. */
  location_skipped?: boolean;
  event_type?: string;
  event_type_id?: string;
  /** Set by the import review when existing events look like this one. */
  match?: ImportMatch;
  /** Position in the review list, so a dismissed event can return to its place. */
  review_order?: number;
}

export interface ImportResult {
  success: boolean;
  /** Added plus updated. */
  imported: number;
  added: number;
  updated: number;
  errors: Array<{ row: number; error: string }>;
}

export interface NewsTranslation {
  title?: string;
  excerpt?: string;
  content?: string;
}

export interface NewsArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  /** Per language; a missing field falls back to the column of the same name. */
  translations?: Partial<Record<'nl' | 'fr' | 'en', NewsTranslation>> | null;
  author: string;
  published: boolean;
  published_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface PushSubscription {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  created_at: string;
  updated_at: string;
}

export interface FeatureFlag {
  key: string;
  enabled: boolean;
  updated_at: string;
  updated_by: string | null;
}
