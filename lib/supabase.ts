"use client";
import { createClient } from "@supabase/supabase-js";

const supabaseUrl = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://placeholder.supabase.co") as string;
const supabaseAnonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "placeholder") as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type UserRole = "admin" | "video_maker" | "preview_maker" | "publisher";

export interface Task {
  id: string;
  number: number;
  niche: string;
  language: string;
  channel_id?: string;
  status: "new" | "video_done" | "preview_done" | "published";
  video_worker_id?: string;
  preview_worker_id?: string;
  publisher_id?: string;
  drive_video_url?: string;
  drive_preview_url?: string;
  youtube_url?: string;
  story?: string;
  veo_prompts?: string;
  title?: string;
  description?: string;
  created_at: string;
  updated_at: string;
  channels?: { name: string };
  video_worker?: { name: string };
  preview_worker?: { name: string };
  publisher?: { name: string };
}
