// Supabase client with fallback defaults for deployment platforms
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';
import { brokeredPreviewStorage } from './previewAuthStorage';

// Fallback values ensure the app builds and runs even when env vars are missing
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || "https://xbxbywrlsylwrzsydnzl.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhieGJ5d3Jsc3lsd3J6c3lkbnpsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgzOTc0MzQsImV4cCI6MjExMzk3MzQzNH0.TFVQpL22bYpJQ3NcxnE8jKWKMWeW6k4hIQ4w5GWyf9g";

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    storage: brokeredPreviewStorage(),
    persistSession: true,
    autoRefreshToken: true,
  }
});
