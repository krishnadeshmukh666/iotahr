import { createFileRoute } from "@tanstack/react-router";
import { deviceTimeToUTC, ingestSchema } from "@/lib/biometric";

export const Route = createFileRoute("/api/public/attendance-ingest")({
  server: { handlers: {
    POST: async ({ request }) => {
      const secret = process.env['ATTENDANCE_API_KEY'];
      if (!secret) return Response.json({ error: "Attendance integration is not configured" }, { status: 503 });
      const supplied = request.headers.get("x-api-key");
      if (!supplied) return Response.json({ error: "Unauthorized" }, { status: 401 });
      // Compare fixed-size digests without exposing any secret information.
      const digest = (v: string) => crypto.subtle.digest("SHA-256", new TextEncoder().encode(v));
      const [a, b] = await Promise.all([digest(secret), digest(supplied)]);
      const { timingSafeEqual } = await import("node:crypto");
      if (!timingSafeEqual(new Uint8Array(a), new Uint8Array(b))) return Response.json({ error: "Unauthorized" }, { status: 401 });
      if (Number(request.headers.get("content-length") ?? 0) > 256000) return Response.json({ error: "Payload too large" }, { status: 413 });
      let input;
      try {
        const body = await request.text();
        if (body.length > 256000) return Response.json({ error: "Payload too large" }, { status: 413 });
        input = ingestSchema.parse(JSON.parse(body));
      } catch { return Response.json({ error: "Invalid payload; use IST times YYYY-MM-DD HH:mm:ss, maximum 1000 punches" }, { status: 400 }); }
      try {
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data, error } = await supabaseAdmin.rpc("ingest_attendance_punches", {
          _device: input.device_serial,
          _punches: input.punches.map((p) => ({ biometric_id: p.biometric_id, punch_time: deviceTimeToUTC(p.time), raw: p })),
        });
        if (error) throw error;
        return Response.json(data, { headers: { "Cache-Control": "no-store" } });
      } catch { console.error("Biometric attendance ingestion failed"); return Response.json({ error: "Could not save punches; retry this batch" }, { status: 500 }); }
    },
  } },
});