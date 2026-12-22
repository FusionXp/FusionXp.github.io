// The pages only import this file. It picks the demo or the real database.
import { IS_DEMO } from "../config.js";
import * as demo from "./demo-backend.js";
import * as supabase from "./supabase-backend.js";

export const api = IS_DEMO ? demo : supabase;
