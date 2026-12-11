import { supabase } from '@data';
import type { ParsedEvent } from '@types';

interface ImageAnalysisResponse {
  success: boolean;
  events: Array<{
    title: string;
    start_date: string;
    end_date?: string;
    start_time?: string;
    end_time?: string;
    location?: string;
    description?: string;
    event_type?: string;
    class_categories?: string[];
    age_groups?: string[];
    registration_url?: string;
    contact_info?: string;
  }>;
  error?: string;
}

const MAX_DIMENSION = 2000;
const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

/**
 * Phone photos are often 5-15 MB. Shrinking them to 2000 px keeps text readable, makes the AI call
 * faster and keeps the edge function within its memory limit. Falls back to the original file
 * when the browser cannot decode or re-encode it.
 */
async function downscale(file: File): Promise<File> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_DIMENSION / Math.max(bitmap.width, bitmap.height));
    if (scale === 1 && file.size <= MAX_UPLOAD_BYTES / 4) {
      bitmap.close();
      return file;
    }
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.85));
    if (!blob) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    // ignored: an undecodable image is sent as is and the server decides
    return file;
  }
}

export async function parseImage(original: File, eventTypes: string[] = []): Promise<ParsedEvent[]> {
  const file = await downscale(original);
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image is too large (max 8 MB). Use a smaller photo or a screenshot.');
  }
  const formData = new FormData();
  formData.append('file', file);
  formData.append('event_types', JSON.stringify(eventTypes));

  const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Supabase configuration missing');
  }

  const apiUrl = `${supabaseUrl}/functions/v1/analyze-image`;

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;

  if (!accessToken) {
    throw new Error('You need to be signed in to import an image.');
  }

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'apikey': supabaseAnonKey,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorText = await response.text();
    let error;
    try {
      error = JSON.parse(errorText);
    } catch {
      // ignored: the error body is not JSON; its raw text becomes the message
      error = { error: errorText };
    }
    throw new Error(error.error || 'Failed to analyze image');
  }

  const data: ImageAnalysisResponse = await response.json();

  if (!data.success || !data.events) {
    throw new Error('Failed to extract events from image');
  }

  if (data.events.length === 0) {
    throw new Error('Could not read any events from this image. Try a clearer photo or use a PDF/CSV file instead.');
  }

  return data.events.map((event, index) => ({
    title: event.title || `Event ${index + 1}`,
    date: event.start_date,
    end_date: event.end_date,
    start_time: event.start_time || null,
    end_time: event.end_time || null,
    location: event.location || '',
    description: event.description || '',
    event_type: event.event_type || undefined,
  })) as ParsedEvent[];
}
