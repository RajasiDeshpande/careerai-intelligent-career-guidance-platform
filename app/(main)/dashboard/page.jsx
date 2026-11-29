import { redirect } from "next/navigation";
import { getIndustryInsights } from "@/actions/dashboard";
import { getUserOnboardingStatus } from "@/actions/user";
import { industries } from "@/data/industries";
import { resolveIndustryProfile } from "@/app/lib/industry-profile";
import { isDatabaseUnavailable } from "@/lib/database-error";
import DatabaseUnavailable from "./_component/database-unavailable";
import DashboardHero from "./_component/dashboard-hero";
import DashboardView from "./_component/dashboard-view";

export default async function DashboardPage() {
  let insights;
  try {
    const { isOnboarded } = await getUserOnboardingStatus();
    if (isOnboarded) insights = await getIndustryInsights();
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    return <DatabaseUnavailable />;
  }

  if (!insights) redirect("/onboarding");
  const selection = resolveIndustryProfile(industries, insights.industry);

  return (
    <div className="space-y-8">
      <DashboardHero
        industry={selection?.industry.name ?? insights.industry.replaceAll("-", " ")}
        specialization={selection?.specialization}
      />
      <DashboardView insights={insights} />
    </div>
  );
}
