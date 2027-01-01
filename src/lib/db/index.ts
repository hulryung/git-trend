import { getCloudflareContext } from "@opennextjs/cloudflare";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

// The D1 binding only exists while a request is being handled, so call this
// inside handlers and components, not at module scope.
export function getDb() {
  return drizzle(getCloudflareContext().env.DB, { schema });
}
