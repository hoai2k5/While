import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db/client";
import { users } from "@/lib/db/schema/users";
import { ThemeProvider } from "@/components/theme/theme-provider";
import { Sidebar } from "@/components/layout/sidebar";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  // Fetch While-specific user preferences not stored in the session token
  const user = await db
    .select({
      themePack: users.themePack,
      timezone: users.timezone,
    })
    .from(users)
    .where(eq(users.id, session.user.id))
    .limit(1)
    .then((rows) => rows[0]);

  // Fallback to safe defaults if the row is somehow missing
  const themePack = user?.themePack ?? "sunrise_sunset";
  const timezone = user?.timezone ?? "Asia/Ho_Chi_Minh";

  return (
    <ThemeProvider
      themePack={themePack}
      timezone={timezone}
    >
      <div className="min-h-screen">
        <Sidebar userName={session.user.name ?? null} userImage={session.user.image ?? null} />
        <main className="mx-auto w-full max-w-[1200px] px-4 py-6 sm:px-8 lg:pl-[68px]">
          {children}
        </main>
      </div>
    </ThemeProvider>
  );
}
