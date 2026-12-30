import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Team Manager",
  description: "Roster, schedule, RSVPs, and live stats for our softball team.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900 antialiased">
        {children}
      </body>
    </html>
  );
}
