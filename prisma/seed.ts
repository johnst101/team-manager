import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../server/generated/prisma/client";

/**
 * Bootstraps the manager account from MANAGER_EMAIL / MANAGER_PHONE.
 * Idempotent: re-running updates the role, phone, and active flag.
 */
async function main() {
  const email = process.env.MANAGER_EMAIL?.trim().toLowerCase();
  const phone = process.env.MANAGER_PHONE?.trim();

  if (!email || !phone) {
    console.log("MANAGER_EMAIL / MANAGER_PHONE not set; skipping seed.");
    return;
  }

  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? "",
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const name = process.env.MANAGER_NAME?.trim() || "Team Manager";
    const manager = await prisma.player.upsert({
      where: { email },
      update: { role: "MANAGER", active: true, phone },
      create: { name, email, phone, role: "MANAGER", positions: [] },
    });
    console.log(`Seeded manager account: ${manager.email} (${manager.name})`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
