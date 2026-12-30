import "server-only";

import { createHash } from "node:crypto";
import { createAdminClient } from "@/lib/supabase/admin";

export async function consumeAuthRateLimit(
  request: Request,
  scope: string,
  maxAttempts: number,
  windowSeconds: number,
  identity = "",
) {
  const ip = request.headers.get("x-real-ip") || "unknown";
  const bucketKey = createHash("sha256")
    .update(`${scope}:${ip}:${identity}`)
    .digest("hex");

  const admin = createAdminClient();
  const { data, error } = await admin.rpc("consume_auth_rate_limit", {
    p_bucket_key: bucketKey,
    p_window_seconds: windowSeconds,
    p_max_attempts: maxAttempts,
  });

  if (error) throw error;
  return data === true;
}
