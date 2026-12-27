import type { Metadata } from "next";
import { TmdbDiscovery } from "@/features/admin/tmdb-discovery";

export const metadata: Metadata = { title: "کشف TMDB" };

export default function AdminTmdbPage() {
  return <TmdbDiscovery />;
}
