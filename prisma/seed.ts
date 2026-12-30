import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { BcryptPasswordHasher } from "../server/auth/passwordHasher";
import { PrismaClient } from "../server/generated/prisma/client";

/**
 * Bootstraps the manager account from MANAGER_EMAIL / MANAGER_PASSWORD.
 * Idempotent: re-running updates the password and role of that account.
 */
async function main() {
  const email = process.env.MANAGER_EMAIL?.trim().toLowerCase();
  const password = process.env.MANAGER_PASSWORD;

  if (!email || !password) {
    console.log("MANAGER_EMAIL / MANAGER_PASSWORD not set; skipping seed.");
    return;
  }
  if (password.length < 8) {
    throw new Error("MANAGER_PASSWORD must be at least 8 characters.");
  }

  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL ?? "",
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const passwordHash = await new BcryptPasswordHasher().hash(password);
    const name = process.env.MANAGER_NAME?.trim() || "Team Manager";
    const manager = await prisma.player.upsert({
      where: { email },
      update: { passwordHash, role: "MANAGER", active: true },
      create: { name, email, passwordHash, role: "MANAGER", positions: [] },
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
