import { redirect } from "next/navigation";
import { getCareerProfile } from "@/actions/user";
import { industries } from "@/data/industries";
import { isDatabaseUnavailable } from "@/lib/database-error";
import DatabaseUnavailable from "../_component/database-unavailable";
import OnboardingForm from "../../onboarding/_components/onboarding-form";

export default async function EditProfilePage() {
  let profile;
  try {
    profile = await getCareerProfile();
  } catch (error) {
    if (!isDatabaseUnavailable(error)) throw error;
    return <DatabaseUnavailable />;
  }
  if (!profile.industry) redirect("/onboarding");

  return <OnboardingForm industries={industries} profile={profile} />;
}
