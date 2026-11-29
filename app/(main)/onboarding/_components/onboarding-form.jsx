"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import useFetch from "@/hooks/use-fetch";
import { onboardingSchema } from "@/app/lib/schema";
import { updateUser } from "@/actions/user";
import { resolveIndustryProfile } from "@/app/lib/industry-profile";
import ProfileIllustration from "./profile-illustration";

const OnboardingForm = ({ industries, profile }) => {
  const router = useRouter();
  const selection = resolveIndustryProfile(industries, profile?.industry);

  const {
    loading: updateLoading,
    fn: updateUserFn,
    data: updateResult,
  } = useFetch(updateUser);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm({
    resolver: zodResolver(onboardingSchema, undefined, { raw: true }),
    defaultValues: {
      industry: selection?.industry.id ?? "",
      subIndustry: selection?.specialization ?? "",
      experience: profile?.experience == null ? "" : String(profile.experience),
      skills: profile?.skills?.join(", ") ?? "",
      bio: profile?.bio ?? "",
    },
  });

  const onSubmit = (values) => updateUserFn(values);

  useEffect(() => {
    if (updateResult?.success && !updateLoading) {
      toast.success(profile ? "Profile updated" : "Profile completed");
      router.replace("/dashboard");
      router.refresh();
    }
  }, [updateResult, updateLoading, profile, router]);

  const watchIndustry = watch("industry");
  const selectedIndustry = industries.find((industry) => industry.id === watchIndustry);
  return (
    <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:gap-6">
      <ProfileIllustration />
      <Card className="min-w-0 rounded-3xl border-blue-400/20 bg-gradient-to-br from-card to-background">
        <CardHeader className="p-5 sm:p-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {profile ? "Edit profile" : "Complete your profile"}
          </h1>
          <CardDescription className="max-w-lg text-base leading-relaxed">
            {profile
              ? "Update your career details and the industry shown on your dashboard."
              : "Select your industry to get personalized career insights and recommendations."}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-5 pb-5 sm:px-8 sm:pb-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="industry">Industry</Label>
              <Select
                value={watchIndustry}
                onValueChange={(value) => {
                  setValue("industry", value);
                  setValue("subIndustry", "");
                }}
              >
                <SelectTrigger id="industry">
                  <SelectValue placeholder="Select an industry" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectLabel>Industries</SelectLabel>
                    {industries.map((ind) => (
                      <SelectItem key={ind.id} value={ind.id}>
                        {ind.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
              {errors.industry && (
                <p className="text-sm text-red-500">
                  {errors.industry.message}
                </p>
              )}
            </div>

            {watchIndustry && (
              <div className="space-y-2">
                <Label htmlFor="subIndustry">Specialization</Label>
                <Select
                  value={watch("subIndustry")}
                  onValueChange={(value) => setValue("subIndustry", value)}
                >
                  <SelectTrigger id="subIndustry">
                    <SelectValue placeholder="Select your specialization" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectLabel>Specializations</SelectLabel>
                      {selectedIndustry?.subIndustries.map((sub) => (
                        <SelectItem key={sub} value={sub}>
                          {sub}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {errors.subIndustry && (
                  <p className="text-sm text-red-500">
                    {errors.subIndustry.message}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="experience">Years of Experience</Label>
              <Input
                id="experience"
                type="number"
                min="0"
                max="50"
                placeholder="Enter years of experience"
                {...register("experience")}
              />
              {errors.experience && (
                <p className="text-sm text-red-500">
                  {errors.experience.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="skills">Skills</Label>
              <Input
                id="skills"
                placeholder="e.g., Python, JavaScript, Project Management"
                {...register("skills")}
              />
              <p className="text-sm text-muted-foreground">
                Separate multiple skills with commas
              </p>
              {errors.skills && (
                <p className="text-sm text-red-500">{errors.skills.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="bio">Professional Bio</Label>
              <Textarea
                id="bio"
                placeholder="Tell us about your professional background..."
                className="min-h-24"
                {...register("bio")}
              />
              {errors.bio && (
                <p className="text-sm text-red-500">{errors.bio.message}</p>
              )}
            </div>

            <Button type="submit" className="h-11 w-full" disabled={updateLoading}>
              {updateLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Saving...
                </>
              ) : (
                profile ? "Save changes" : "Complete profile"
              )}
            </Button>
            {profile && (
              <Button asChild variant="ghost" className="w-full">
                <Link href="/dashboard">Cancel</Link>
              </Button>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
};

export default OnboardingForm;
