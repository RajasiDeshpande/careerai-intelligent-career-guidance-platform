import React from "react";
import { Button } from "./ui/button";
import { LayoutDashboard } from "lucide-react";
import Link from "next/link";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import Image from "next/image";
import { checkUser } from "@/lib/checkUser";
import GrowthToolsMenu from "./growth-tools-menu";

export default async function Header() {
  await checkUser();

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-border bg-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <nav aria-label="Main navigation" className="career-shell flex h-16 items-center justify-between gap-3">
        <Link href="/">
          <Image
            src={"/logo.png"}
            alt="CareerAI home"
            width={200}
            height={60}
            className="h-10 w-auto rounded-lg object-contain sm:h-12"
          />
        </Link>

        {/* Action Buttons */}
        <div className="flex items-center space-x-2 md:space-x-4">
          <SignedIn>
            <Button asChild variant="outline" className="h-10 max-md:w-10 max-md:px-0">
              <Link href="/dashboard" data-nav-label="Industry Insights">
                <LayoutDashboard aria-hidden="true" className="size-4" />
                <span className="max-md:sr-only">Industry Insights</span>
              </Link>
            </Button>
            {/* Growth Tools Dropdown */}
            <GrowthToolsMenu />
          </SignedIn>

          <SignedOut>
            <SignInButton>
              <Button variant="outline" className="h-10">Sign In</Button>
            </SignInButton>
          </SignedOut>

          <SignedIn>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: "w-10 h-10",
                  userButtonPopoverCard: "shadow-xl",
                  userPreviewMainIdentifier: "font-semibold",
                },
              }}
              afterSignOutUrl="/"
            />
          </SignedIn>
        </div>
      </nav>
    </header>
  );
}
