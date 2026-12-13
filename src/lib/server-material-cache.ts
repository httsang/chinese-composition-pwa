import { INITIAL_CACHED_MATERIALS } from "@/lib/seed-data";
import { getServerSupabase } from "@/lib/supabase";
import type {
  MaterialCategory,
  StructuredMaterialContent,
  WebMaterialCacheItem,
} from "@/types/composition";

// In-memory cache persists across warm requests when Supabase is not configured
const memoryCache = new Map<string, WebMaterialCacheItem>(
  INITIAL_CACHED_MATERIALS.map((item) => [item.topic_hash, { ...item }])
);

export function buildTopicHash(category: MaterialCategory, query: string): string {
  const normalized = query
    .trim()
    .toLowerCase()
    .replace(/[\s，,。！？?!、/\\|]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return `${category}_${normalized || "general"}`.slice(0, 120);
}

export async function listCachedMaterials(
  category?: MaterialCategory
): Promise<WebMaterialCacheItem[]> {
  const supabase = getServerSupabase();

  if (supabase) {
    let query = supabase
      .from("web_material_cache")
      .select("*")
      .order("created_at", { ascending: false });

    if (category) {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (!error && data && data.length > 0) {
      return data as WebMaterialCacheItem[];
    }
  }

  const items = Array.from(memoryCache.values()).sort((a, b) =>
    b.created_at.localeCompare(a.created_at)
  );
  return category ? items.filter((i) => i.category === category) : items;
}

export async function findCachedMaterial(
  category: MaterialCategory,
  searchQuery: string
): Promise<WebMaterialCacheItem | null> {
  const topicHash = buildTopicHash(category, searchQuery);
  const keyword = searchQuery.trim().toLowerCase();
  const supabase = getServerSupabase();

  if (supabase) {
    // 1. Exact topic_hash match
    const { data: exact } = await supabase
      .from("web_material_cache")
      .select("*")
      .eq("topic_hash", topicHash)
      .maybeSingle();

    if (exact) {
      const nextCount = (exact.usage_count ?? 1) + 1;
      await supabase
        .from("web_material_cache")
        .update({ usage_count: nextCount })
        .eq("id", exact.id);
      return { ...(exact as WebMaterialCacheItem), usage_count: nextCount };
    }

    // 2. Category + keyword match
    if (keyword.length >= 2) {
      const { data: candidates } = await supabase
        .from("web_material_cache")
        .select("*")
        .eq("category", category)
        .limit(30);

      if (candidates) {
        const hit = (candidates as WebMaterialCacheItem[]).find(
          (item) =>
            item.search_query.toLowerCase().includes(keyword) ||
            keyword.includes(item.search_query.toLowerCase()) ||
            item.structured_content?.title?.toLowerCase().includes(keyword)
        );
        if (hit) {
          const nextCount = (hit.usage_count ?? 1) + 1;
          await supabase
            .from("web_material_cache")
            .update({ usage_count: nextCount })
            .eq("id", hit.id);
          return { ...hit, usage_count: nextCount };
        }
      }
    }
  }

  // Fallback to in-memory / seed cache
  const exactMem = memoryCache.get(topicHash);
  if (exactMem) {
    exactMem.usage_count += 1;
    return { ...exactMem };
  }

  if (keyword.length >= 2) {
    for (const item of memoryCache.values()) {
      if (item.category !== category) continue;
      if (
        item.search_query.toLowerCase().includes(keyword) ||
        keyword.includes(item.search_query.toLowerCase()) ||
        item.structured_content.title.toLowerCase().includes(keyword)
      ) {
        item.usage_count += 1;
        return { ...item };
      }
    }
  }

  return null;
}

export async function saveCachedMaterial(params: {
  topic_hash: string;
  category: MaterialCategory;
  search_query: string;
  structured_content: StructuredMaterialContent;
  source_urls: string[];
}): Promise<WebMaterialCacheItem> {
  const supabase = getServerSupabase();

  if (supabase) {
    const { data, error } = await supabase
      .from("web_material_cache")
      .upsert(
        {
          topic_hash: params.topic_hash,
          category: params.category,
          search_query: params.search_query,
          structured_content: params.structured_content,
          source_urls: params.source_urls,
          usage_count: 1,
        },
        { onConflict: "topic_hash" }
      )
      .select("*")
      .single();

    if (!error && data) {
      const saved = data as WebMaterialCacheItem;
      memoryCache.set(saved.topic_hash, saved);
      return saved;
    }
  }

  const localItem: WebMaterialCacheItem = {
    id: `wm-${Date.now()}`,
    topic_hash: params.topic_hash,
    category: params.category,
    search_query: params.search_query,
    structured_content: params.structured_content,
    source_urls: params.source_urls,
    usage_count: 1,
    created_at: new Date().toISOString(),
  };
  memoryCache.set(localItem.topic_hash, localItem);
  return localItem;
}
