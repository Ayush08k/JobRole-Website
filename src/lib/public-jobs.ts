import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./config";
import { LOCAL_PREVIEW_JOBS } from "./local-jobs";
import type { Job } from "./types";

export const getJob = cache(async (id: string): Promise<Job> => {
  if (!isSupabaseConfigured()) return LOCAL_PREVIEW_JOBS.find(j => j.id === id) ?? notFound();
  if (!/^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i.test(id)) notFound();
  const db = await createClient();
  const { data, error } = await db.from("jobs").select("*").eq("status", "open").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ?? notFound();
});

export const firstJobs = cache(async (category = "jobs", state = "all-openings"): Promise<Job[]> => {
  if (!isSupabaseConfigured()) return LOCAL_PREVIEW_JOBS;
  const db = await createClient();
  const nowIso = new Date().toISOString();
  let query = db
    .from("jobs")
    .select("*")
    .eq("status", "open")
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`);
  if (state === "remote") query = query.eq("work_mode", "Remote");
  else if (state !== "all-openings") query = query.eq("state", state);
  if (category !== "jobs") query = query.eq("job_type", category === "internship" ? "Internship" : "Walk-in");
  const { data, error } = await query
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  return data ?? [];
});

export const jobsByField = cache(async (fieldName: string): Promise<Job[]> => {
  if (!isSupabaseConfigured()) {
    const token = fieldName.toLowerCase().split(/[\s/&]+/)[0];
    return LOCAL_PREVIEW_JOBS.filter((j) =>
      `${j.field || ""} ${j.title} ${(j.skills || []).join(" ")}`
        .toLowerCase()
        .includes(token)
    );
  }
  const db = await createClient();
  const nowIso = new Date().toISOString();
  const { data, error } = await db
    .from("jobs")
    .select("*")
    .eq("status", "open")
    .eq("field", fieldName)
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(20);
  if (error) throw error;
  return data ?? [];
});

type Listing = Pick<Job, "id" | "company_name" | "location" | "state" | "work_mode" | "job_type" | "updated_at" | "created_at">;

export const directory = cache(async (): Promise<Listing[]> => {
  if (!isSupabaseConfigured()) return LOCAL_PREVIEW_JOBS;
  const db = await createClient();
  const rows: Listing[] = [];
  while (true) {
    const { data, error } = await db.from("jobs")
      .select("id,company_name,location,state,work_mode,job_type,updated_at,created_at")
      .eq("status", "open")
      .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
      .order("id").range(rows.length, rows.length + 499);
    if (error) throw error;
    rows.push(...data);
    if (data.length < 500) return rows;
  }
});
