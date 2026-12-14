import type { Metadata } from "next";
import { StoryProvider } from "@/context/StoryContext";
import "./globals.css";

export const metadata: Metadata = {
  title: "The Oracle Engine — Living Manhua",
  description:
    "Every action becomes a comic panel. Type your story and watch it drawn before your eyes in beautiful Murim manhua style. Multiplayer — share the same world with other cultivators.",
  openGraph: {
    title: "The Oracle Engine",
    description:
      "A living manhua — every action drawn as a permanent comic panel, shared across all players in real time.",
    type: "website",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#1a120b",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <StoryProvider>{children}</StoryProvider>
      </body>
    </html>
  );
}