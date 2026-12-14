import { queryOptions, useQuery } from "@tanstack/react-query";
import type { BadgeKind } from "@/components/Badges";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { useAuth } from "./auth";

export type MapRow = Tables<"maps">;
export type SkinRow = Tables<"skins">;

export const DEFAULT_MAP: MapRow = {
  id: "00000000-0000-0000-0000-000000000001",
  name: "Estação Central",
  sky_color: "#07061a",
  fog_color: "#120a35",
  ground_color: "#15122b",
  accent_color: "#7c3aed",
  train_color: "#2563eb",
  speed_mul: 1,
  is_free: true,
  published: true,
  created_at: "",
};

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  if (res.data === null) throw new Error("Sem dados");
  return res.data;
}

export const meQuery = (userId: string) =>
  queryOptions({
    queryKey: ["me", userId],
    queryFn: async () => {
      const [profile, badges, skins, maps, admin] = await Promise.all([
        supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
        supabase.from("player_badges").select("badge").eq("user_id", userId),
        supabase.from("owned_skins").select("skin_id").eq("user_id", userId),
        supabase.from("owned_maps").select("map_id").eq("user_id", userId),
        supabase.rpc("has_role", { _user_id: userId, _role: "admin" }),
      ]);
      if (profile.error) throw new Error(profile.error.message);
      if (!profile.data) throw new Error("Perfil não encontrado");
      return {
        profile: profile.data,
        badges: must(badges).map((b) => b.badge) as BadgeKind[],
        ownedSkins: must(skins).map((s) => s.skin_id),
        ownedMaps: must(maps).map((m) => m.map_id),
        isAdmin: admin.data === true,
      };
    },
  });

export function useMe() {
  const { user, ready } = useAuth();
  const q = useQuery({ ...meQuery(user?.id ?? "none"), enabled: !!user });
  return { user, ready, me: user ? q.data : undefined, loading: !ready || (!!user && q.isLoading) };
}

export const skinsQuery = queryOptions({
  queryKey: ["skins"],
  queryFn: async () => must(await supabase.from("skins").select("*").order("sort")),
  staleTime: 5 * 60_000,
});

export const mapsQuery = queryOptions({
  queryKey: ["maps", "published"],
  queryFn: async () =>
    must(await supabase.from("maps").select("*").eq("published", true).order("created_at")),
});

export const announcementsQuery = queryOptions({
  queryKey: ["announcements", "active"],
  queryFn: async () =>
    must(
      await supabase
        .from("announcements")
        .select("*")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(3),
    ),
});

export const leaderboardQuery = queryOptions({
  queryKey: ["leaderboard"],
  queryFn: async () => {
    const rows = must(
      await supabase
        .from("profiles")
        .select("id, display_name, best_time_ms, equipped_skin")
        .gt("best_time_ms", 0)
        .order("best_time_ms", { ascending: false })
        .limit(50),
    );
    const ids = rows.map((r) => r.id);
    const badges = ids.length
      ? must(await supabase.from("player_badges").select("user_id, badge").in("user_id", ids))
      : [];
    return rows.map((r) => ({
      ...r,
      badges: badges.filter((b) => b.user_id === r.id).map((b) => b.badge) as BadgeKind[],
    }));
  },
});
