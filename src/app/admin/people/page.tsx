import type { Metadata } from "next";
import { PeopleManager } from "@/features/admin/people-manager";

export const metadata: Metadata = { title: "بازیگران و عوامل" };
export default function AdminPeoplePage() { return <PeopleManager />; }
