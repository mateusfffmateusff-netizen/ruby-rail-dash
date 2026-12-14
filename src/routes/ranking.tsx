import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { PlayerName } from "@/components/Badges";
import { SiteShell } from "@/components/SiteShell";
import { formatTime } from "@/game/sim/reward";
import { useAuth } from "@/lib/auth";
import { leaderboardQuery } from "@/lib/data";

export const Route = createFileRoute("/ranking")({
  head: () => ({
    meta: [
      { title: "Ranking — Neon Rails" },
      { name: "description", content: "Os melhores tempos de sobrevivência do Neon Rails." },
      { property: "og:title", content: "Ranking — Neon Rails" },
      { property: "og:description", content: "Veja quem sobreviveu mais tempo sem pegar moedas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Ranking,
});

function Ranking() {
  const { user } = useAuth();
  const { data, isLoading, error } = useQuery(leaderboardQuery);
  return (
    <SiteShell title="Ranking" subtitle="Maiores tempos de sobrevivência sem pegar moedas.">
      {isLoading && <p className="text-muted-foreground">Carregando...</p>}
      {error && <p className="text-destructive">Não foi possível carregar o ranking.</p>}
      {data && data.length === 0 && (
        <p className="panel p-6 text-center text-muted-foreground">
          Ainda não há recordes. Seja o primeiro!
        </p>
      )}
      <ol className="grid gap-2">
        {data?.map((p, i) => (
          <li
            key={p.id}
            className={`panel grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 ${p.id === user?.id ? "border-primary" : ""}`}
          >
            <span
              className={`font-display text-xl font-bold ${i === 0 ? "text-gold" : i < 3 ? "text-azure" : "text-muted-foreground"}`}
            >
              {i + 1}
            </span>
            <PlayerName name={p.display_name} badges={p.badges} />
            <span className="font-display text-lg font-bold tabular-nums">
              {formatTime(p.best_time_ms)}
            </span>
          </li>
        ))}
      </ol>
    </SiteShell>
  );
}
