import { redirect } from "next/navigation";
import { getIndustryInsights } from "@/actions/dashboard";
import { getUserOnboardingStatus } from "@/actions/user";
import { industries } from "@/data/industries";
import { resolveIndustryProfile } from "@/app/lib/industry-profile";
import { isDatabaseUnavailable } from "@/lib/database-error";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import DatabaseUnavailable from "./_component/database-unavailable";
import DashboardHero from "./_component/dashboard-hero";
import DashboardView from "./_component/dashboard-view";

export default async function DashboardPage() {
  let industryInsights;
  try {
    const { isOnboarded } = await getUserOnboardingStatus();
    if (isOnboarded) industryInsights = await getIndustryInsights();
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    return <DatabaseUnavailable />;
  }

  if (!industryInsights) redirect("/onboarding");
  const { industry, snapshot } = industryInsights;
  const selection = resolveIndustryProfile(industries, industry);

  return (
    <div className="space-y-8">
      <DashboardHero
        industry={selection?.industry.name ?? industry.replaceAll("-", " ")}
        specialization={selection?.specialization}
      />
      {snapshot ? (
        <DashboardView insights={snapshot.insights} isFallback={snapshot.isFallback} />
      ) : (
        <Card>
          <CardHeader>
            <CardTitle>Industry insights unavailable</CardTitle>
            <CardDescription>
              There is no usable market data for this industry yet. Check back after the next refresh.
            </CardDescription>
          </CardHeader>
        </Card>
      )}
    </div>
  );
}
