import "dotenv/config";

/**
 * Usage: pnpm auth:link <email>
 * Prints a fresh one-time login link for an existing roster player/manager.
 * Useful for bootstrapping the first manager login before any session exists.
 */
async function main() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email) {
    console.error("Usage: pnpm auth:link <email>");
    process.exit(1);
  }

  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("../server/generated/prisma/client");
  const { generateLoginToken, hashLoginToken } = await import(
    "../server/auth/loginToken"
  );

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL ?? "" }),
  });

  try {
    const player = await prisma.player.findUnique({ where: { email } });
    if (!player) {
      console.error(`No player found with email ${email}.`);
      process.exitCode = 1;
      return;
    }
    if (!player.active) {
      console.error(`${player.name} is inactive; reactivate them before issuing a link.`);
      process.exitCode = 1;
      return;
    }

    const token = generateLoginToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await prisma.loginToken.create({
      data: {
        tokenHash: hashLoginToken(token),
        playerId: player.id,
        expiresAt,
      },
    });

    const baseUrl = (process.env.APP_URL ?? "http://localhost:3000").replace(
      /\/$/,
      "",
    );
    console.log(`Login link for ${player.name} (${player.email}):`);
    console.log(`${baseUrl}/auth/link/${token}`);
    console.log(`Expires: ${expiresAt.toISOString()}`);
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
