// Settings of the site.

// Leave these two empty to use the demo (everything stays in the visitor's browser).
// With a Supabase project, write its URL and its PUBLISHABLE key here.
// Never write a secret key or the service_role key in this file: everyone can read it.
export const SUPABASE_URL = "";
export const SUPABASE_KEY = "";

export const IS_DEMO = SUPABASE_URL === "";

export const TIME_ZONE = "America/Guayaquil";
export const PANEL_IDLE_MS = 15 * 60 * 1000;
