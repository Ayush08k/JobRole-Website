import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/config";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const limit = Math.min(Math.max(Number(searchParams.get("limit")) || 10, 1), 50);
  const offset = Math.max(Number(searchParams.get("offset")) || 0, 0);
  const interestsParam = searchParams.get("interests") || "";
  const interests = interestsParam
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const jobType = searchParams.get("jobType") || null;
  const state = searchParams.get("state") || null;

  if (!isSupabaseConfigured()) {
    return NextResponse.json({
      jobs: [],
      offset,
      limit,
      total: 0,
      hasMore: false,
      configured: false,
    });
  }

  const supabase = await createClient();

  // Primary: use SQL RPC public.get_paginated_jobs (prioritizes interests, then ALL open jobs across India)
  const { data: rpcData, error: rpcError } = state === "remote" ? { data: null, error: null } : await supabase.rpc(
    "get_paginated_jobs",
    {
      p_limit: limit,
      p_offset: offset,
      p_interests: interests,
      p_job_type: jobType && jobType !== "all" ? jobType : null,
      p_state: state && state !== "all-openings" ? state : null,
    }
  );

  if (!rpcError && Array.isArray(rpcData)) {
    const total = rpcData.length > 0 ? Number(rpcData[0].total_count || 0) : offset;
    return NextResponse.json({
      jobs: rpcData,
      offset,
      limit,
      total,
      hasMore: offset + rpcData.length < total,
      configured: true,
    });
  }

  // Safe fallback if RPC hasn't been executed yet: standard Supabase range pagination
  const nowIso = new Date().toISOString();
  let query = supabase
    .from("jobs")
    .select("*", { count: "exact" })
    .eq("status", "open")
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (jobType && jobType !== "all") {
    query = query.eq("job_type", jobType);
  }
  if (state === "remote") query = query.eq("work_mode", "Remote");
  else if (state && state !== "all-openings") {
    query = query.eq("state", state);
  }

  const { data, count, error } = await query;
  if (error) {
    return NextResponse.json(
      { error: error.message, jobs: [], hasMore: false },
      { status: 500 }
    );
  }

  const total = count ?? 0;
  const rows = data ?? [];
  return NextResponse.json({
    jobs: rows,
    offset,
    limit,
    total,
    hasMore: offset + rows.length < total,
    configured: true,
  });
}
