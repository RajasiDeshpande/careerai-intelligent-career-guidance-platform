import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { db } from "./prisma";

// Fast JWT check first; avoid external Clerk currentUser() HTTP round-trips on every page load.
export const checkUser = cache(async () => {
  const { userId } = await auth();
  if (!userId) {
    return null;
  }

  try {
    const loggedInUser = await db.user.findUnique({
      where: {
        clerkUserId: userId,
      },
    });

    if (loggedInUser) {
      return loggedInUser;
    }

    const user = await currentUser();
    if (!user) {
      return null;
    }

    const name = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || "CareerAI User";

    const newUser = await db.user.create({
      data: {
        clerkUserId: user.id,
        name,
        imageUrl: user.imageUrl,
        email: user.emailAddresses[0].emailAddress,
      },
    });

    return newUser;
  } catch (error) {
    console.log(error.message);
  }
});
