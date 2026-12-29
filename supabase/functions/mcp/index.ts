import { createMcpHandler } from "@modelcontextprotocol/server";
import { pipeline } from "@supabase/middleware";
import { withOAuthProtectedResource, withSupabase } from "@supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CookyServer } from "./CookyServer.ts";
import { CookyToolsets } from "./CookyToolsets.ts";

Deno.serve(
  pipeline(
    [withOAuthProtectedResource(), withSupabase({ auth: "user" })],
    (request, { supabase, userClaims }) => {
      const toolsets = new CookyToolsets(
        supabase as unknown as SupabaseClient,
        userClaims!.id,
        Deno.env.get("SUPABASE_URL")!,
        Deno.env.get("COOKY_APP_URL") ?? "https://cooky.noria-vh.com",
      );
      const handler = createMcpHandler(() => new CookyServer(toolsets.All()).Server(), {
        onerror: (error) => console.error("MCP request failed", error),
      });
      return handler.fetch(request);
    },
  ),
);
