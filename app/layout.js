import { Suspense } from "react";
import "./globals.css";
import Link from "next/link";
import { ClerkProvider } from "@clerk/nextjs";
import { Toaster } from "sonner";
import Header from "@/components/header";
import NavigationProgress from "@/components/navigation-progress";
import { ThemeProvider } from "@/components/theme-provider";
import { dark } from "@clerk/themes";

export const metadata = {
  title: "CareerAI | AI Career Coach",
  description: "Explore industry insights, build your application, and prepare for interviews with CareerAI.",
};

export default function RootLayout({ children }) {
  return (
    <ClerkProvider
      appearance={{
        baseTheme: dark,
        variables: {
          colorPrimary: "hsl(var(--primary))",
          colorTextOnPrimaryBackground: "hsl(var(--primary-foreground))",
          colorBackground: "hsl(var(--card))",
          colorInputBackground: "hsl(var(--background))",
        },
      }}
    >
      <html lang="en" className="dark" suppressHydrationWarning>
        <head>
          <link rel="icon" href="/logo.png" sizes="any" />
        </head>
        <body>
          <ThemeProvider
            attribute="class"
            defaultTheme="dark"
            forcedTheme="dark"
            enableSystem={false}
            disableTransitionOnChange
          >
            <Suspense fallback={null}>
              <NavigationProgress />
            </Suspense>
            <Header />
            <main className="min-h-screen">{children}</main>
            <Toaster theme="dark" richColors />

            <footer className="border-t border-border bg-card py-7">
              <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
                <p>
                  Made with 💗 by{" "}
                  <Link href="/algonauts" className="text-primary underline underline-offset-4">
                    Team AlgoNauts
                  </Link>
                </p>
              </div>
            </footer>
          </ThemeProvider>
        </body>
      </html>
    </ClerkProvider>
  );
}
