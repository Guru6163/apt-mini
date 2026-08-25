import { redirect } from "next/navigation";

import { WorkplaceIntro } from "@/components/workplace/workplace-intro";
import { createClient } from "@/lib/supabase/server";
import { getNorthstarBriefing } from "@/lib/workspaces/start";

export default async function WorkplacePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const briefing = await getNorthstarBriefing();

  return (
    <WorkplaceIntro
      companyName={briefing.companyName}
      companyDescription={briefing.companyDescription}
      role={briefing.role}
      team={briefing.team}
      incident={briefing.incident}
      timeLimitMinutes={briefing.timeLimitMinutes}
    />
  );
}
