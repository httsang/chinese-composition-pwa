import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase, isSupabaseConfigured } from "@/lib/supabase";
import { hasGeminiApiKey } from "@/lib/gemini";

export async function GET() {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({
      supabaseConnected: false,
      geminiConfigured: hasGeminiApiKey(),
    });
  }

  try {
    const [progressRes, skillsRes, essaysRes, typosRes, materialsRes] =
      await Promise.all([
        supabase
          .from("user_progress")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("learned_skills").select("*").order("last_reviewed_at", { ascending: false }),
        supabase.from("essay_records").select("*").order("created_at", { ascending: false }),
        supabase.from("typo_bank").select("*").order("created_at", { ascending: false }),
        supabase.from("web_material_cache").select("*").order("created_at", { ascending: false }),
      ]);

    return NextResponse.json({
      supabaseConnected: true,
      geminiConfigured: hasGeminiApiKey(),
      progress: progressRes.data || null,
      skills: skillsRes.data || [],
      essays: essaysRes.data || [],
      typos: typosRes.data || [],
      materials: materialsRes.data || [],
    });
  } catch (err) {
    console.error("[GET /api/sync] error:", err);
    return NextResponse.json({
      supabaseConnected: isSupabaseConfigured(),
      geminiConfigured: hasGeminiApiKey(),
      error: "Supabase 查詢失敗，已回退本地快取模式",
    });
  }
}

export async function POST(req: NextRequest) {
  const supabase = getServerSupabase();
  if (!supabase) {
    return NextResponse.json({ synced: false, reason: "local_mode" });
  }

  try {
    const body = await req.json();

    if (body.progress) {
      const { student_name, streak_days, total_xp, last_active_date } = body.progress;
      const { data: existing } = await supabase
        .from("user_progress")
        .select("id")
        .limit(1)
        .maybeSingle();

      if (existing?.id) {
        await supabase
          .from("user_progress")
          .update({
            student_name,
            streak_days,
            total_xp,
            last_active_date,
            updated_at: new Date().toISOString(),
          })
          .eq("id", existing.id);
      } else {
        await supabase.from("user_progress").insert({
          student_name,
          streak_days,
          total_xp,
          last_active_date,
        });
      }
    }

    if (body.skill) {
      const {
        category,
        skill_name,
        mastery_level,
        practice_count,
        best_example_sentence,
        last_reviewed_at,
      } = body.skill;
      await supabase.from("learned_skills").upsert(
        {
          category,
          skill_name,
          mastery_level,
          practice_count,
          best_example_sentence,
          last_reviewed_at,
        },
        { onConflict: "category,skill_name" }
      );
    }

    if (body.typo) {
      const {
        wrong_char,
        correct_char,
        context_phrase,
        correct_streak,
        is_mastered,
      } = body.typo;
      await supabase.from("typo_bank").upsert(
        {
          wrong_char,
          correct_char,
          context_phrase,
          correct_streak,
          is_mastered,
        },
        { onConflict: "wrong_char,correct_char,context_phrase" }
      );
    }

    return NextResponse.json({ synced: true });
  } catch (err) {
    console.error("[POST /api/sync] error:", err);
    return NextResponse.json({ synced: false }, { status: 200 });
  }
}
