// Answers like Supabase: one login address and one address per SQL function.
import { callFunction, OWNER_ID, startDatabase } from "./database-helper.js";

export async function createFakeSupabase() {
  const db = await startDatabase();

  async function answer(path, headers, body) {
    if (path.startsWith("/auth/v1/token")) {
      if (body.password !== "correct-password" && body.refresh_token !== "refresh") {
        return { status: 400, body: { message: "Invalid login credentials" } };
      }
      return { status: 200, body: { access_token: "owner-token", refresh_token: "refresh", expires_in: 3600 } };
    }
    if (path.startsWith("/auth/v1/logout")) return { status: 200, body: null };

    const authorization = headers.Authorization ?? headers.authorization;
    const userId = authorization === "Bearer owner-token" ? OWNER_ID : null;
    const args = Object.fromEntries(Object.entries(body).map(([key, value]) =>
      [key, value !== null && typeof value === "object" ? JSON.stringify(value) : value]));
    try {
      return { status: 200, body: await callFunction(db, { userId }, path.split("/").pop(), args) };
    } catch (error) {
      return { status: 400, body: { message: error.message } };
    }
  }

  return { answer };
}
