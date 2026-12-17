import { supabase } from '@data';

// The production address in every environment: only it keeps working in someone's calendar app.
const FEED_ORIGIN = 'https://bmxkalender.be';

/** The signed-in user's private feed (issue 185). The database takes the user from the session. */
export const calendarFeedService = {
  /** The user's token, created on first use. Also stores `locale` as the language of the feed's own text. */
  async getToken(locale: string): Promise<string> {
    const { data, error } = await supabase.rpc('calendar_feed_token', { p_locale: locale });
    if (error) throw error;
    return data as string;
  },

  /** Replaces the token: the old address stops working at once. */
  async resetToken(locale: string): Promise<string> {
    const { data, error } = await supabase.rpc('reset_calendar_feed_token', { p_locale: locale });
    if (error) throw error;
    return data as string;
  },

  feedUrl(token: string): string {
    return `${FEED_ORIGIN}/feed/${encodeURIComponent(token)}/calendar.ics`;
  },
};
