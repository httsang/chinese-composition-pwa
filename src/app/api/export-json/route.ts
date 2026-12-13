import { NextRequest, NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase";
import { listCachedMaterials } from "@/lib/server-material-cache";
import type { ExportPayload } from "@/types/composition";

function todayDateFilename(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `chinese_essay_records_${y}-${m}-${d}.json`;
}

export async function GET(req: NextRequest) {
  try {
    const essayId = req.nextUrl.searchParams.get("essayId");
    const supabase = getServerSupabase();
    const materials = await listCachedMaterials();

    let studentName = process.env.NEXT_PUBLIC_DEFAULT_STUDENT_NAME || "子柔";
    let streakDays = 0;
    let totalXp = 0;
    let learnedSkills: ExportPayload["learned_skills"] = [];
    let typoBank: ExportPayload["typo_bank"] = [];
    let essayRecords: ExportPayload["essay_records"] = [];

    if (supabase) {
      const [progressRes, skillsRes, typosRes, essaysRes] = await Promise.all([
        supabase
          .from("user_progress")
          .select("*")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase.from("learned_skills").select("*").order("last_reviewed_at", { ascending: false }),
        supabase.from("typo_bank").select("*").order("created_at", { ascending: false }),
        essayId
          ? supabase.from("essay_records").select("*").eq("id", essayId)
          : supabase.from("essay_records").select("*").order("created_at", { ascending: false }),
      ]);

      if (progressRes.data) {
        studentName = progressRes.data.student_name || studentName;
        streakDays = progressRes.data.streak_days || 0;
        totalXp = progressRes.data.total_xp || 0;
      }

      if (skillsRes.data) {
        learnedSkills = skillsRes.data.map((s) => ({
          category: s.category,
          skill_name: s.skill_name,
          mastery_level: s.mastery_level,
          practice_count: s.practice_count,
          best_example_sentence: s.best_example_sentence || "",
          last_reviewed_at: s.last_reviewed_at,
        }));
      }

      if (typosRes.data) {
        typoBank = typosRes.data.map((t) => ({
          wrong_char: t.wrong_char,
          correct_char: t.correct_char,
          context_phrase: t.context_phrase,
          correct_streak: t.correct_streak,
          is_mastered: t.is_mastered,
        }));
      }

      if (essaysRes.data) {
        essayRecords = essaysRes.data.map((e) => ({
          id: e.id,
          title: e.title,
          created_at: e.created_at,
          total_score: e.total_score,
          score_breakdown: e.score_breakdown,
          transcribed_text: e.transcribed_text || "",
          strengths: e.strengths || [],
          improvements: e.improvements || [],
          sentence_upgrades: e.sentence_upgrades || [],
        }));
      }
    }

    const payload: ExportPayload = {
      export_metadata: {
        app_name: "香港高小呈分試中文作文特訓 PWA",
        exported_at: new Date().toISOString(),
        student_name: studentName,
        schema_version: "1.0",
      },
      summary_stats: {
        streak_days: streakDays,
        total_xp: totalXp,
        total_essays_analyzed: essayRecords.length,
        mastered_typos_count: typoBank.filter((t) => t.is_mastered).length,
        cached_web_materials_count: materials.length,
      },
      learned_skills: learnedSkills,
      typo_bank: typoBank,
      essay_records: essayRecords,
    };

    const filename = essayId
      ? `chinese_essay_single_${essayId.slice(0, 8)}.json`
      : todayDateFilename();

    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("[GET /api/export-json] error:", err);
    return NextResponse.json({ error: "匯出 JSON 失敗" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as {
      payload: ExportPayload;
      filename?: string;
    };
    const filename = body.filename || todayDateFilename();
    return new NextResponse(JSON.stringify(body.payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    console.error("[POST /api/export-json] error:", err);
    return NextResponse.json({ error: "匯出 JSON 失敗" }, { status: 500 });
  }
}
