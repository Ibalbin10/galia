import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase-server";
import { AppNav } from "@/components/app-nav";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("relationship_id")
    .eq("id", user.id)
    .single();

  let noPair = !profile?.relationship_id;

  if (profile?.relationship_id) {
    const { data: rel } = await supabase
      .from("relationships")
      .select("partner_1_id, partner_2_id")
      .eq("id", profile.relationship_id)
      .single();

    noPair = !rel?.partner_1_id || !rel?.partner_2_id;
  }

  return (
    <div className="min-h-screen">
      <AppNav noPair={noPair} />
      <main className="mx-auto max-w-2xl px-6 py-8">{children}</main>
    </div>
  );
}
