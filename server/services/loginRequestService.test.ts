import { describe, expect, it } from "vitest";
import type { EmailMessage, EmailSender } from "../integrations/email";
import type {
  CreateLoginTokenInput,
  LoginTokenRepository,
} from "../repositories/loginTokenRepository";
import type { Player, PlayerRepository } from "../repositories/playerRepository";
import { LoginLinkService } from "./loginLinkService";
import { LoginRequestService } from "./loginRequestService";

function player(overrides: Partial<Player> = {}): Player {
  return {
    id: "p1",
    name: "Tyler Johnson",
    phone: "(555) 123-4567",
    email: "tyler@example.com",
    jerseyNumber: null,
    bats: null,
    throws: null,
    role: "MANAGER",
    positions: ["SS", "RF"],
    active: true,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

class FakePlayerRepository implements PlayerRepository {
  constructor(private readonly players: Player[] = []) {}

  findAllActive(): Promise<Player[]> {
    return Promise.resolve(this.players.filter((p) => p.active));
  }
  findAllInactive(): Promise<Player[]> {
    return Promise.resolve(this.players.filter((p) => !p.active));
  }
  findById(id: string): Promise<Player | null> {
    return Promise.resolve(this.players.find((p) => p.id === id) ?? null);
  }
  findByEmail(email: string): Promise<Player | null> {
    return Promise.resolve(this.players.find((p) => p.email === email) ?? null);
  }
  create(): Promise<Player> {
    throw new Error("not used");
  }
  update(): Promise<Player> {
    throw new Error("not used");
  }
  delete(): Promise<void> {
    throw new Error("not used");
  }
}

class FakeTokenRepository implements LoginTokenRepository {
  readonly hashes = new Set<string>();
  create(input: CreateLoginTokenInput): Promise<void> {
    this.hashes.add(input.tokenHash);
    return Promise.resolve();
  }
  invalidateUnusedForPlayer(): Promise<void> {
    return Promise.resolve();
  }
  findUserByValidToken(): Promise<null> {
    return Promise.resolve(null);
  }
  consume(): Promise<null> {
    return Promise.resolve(null);
  }
}

class FakeEmailSender implements EmailSender {
  readonly sent: EmailMessage[] = [];
  send(message: EmailMessage): Promise<void> {
    this.sent.push(message);
    return Promise.resolve();
  }
}

function setup(players: Player[]) {
  const tokens = new FakeTokenRepository();
  const links = new LoginLinkService(tokens);
  const email = new FakeEmailSender();
  const service = new LoginRequestService(
    new FakePlayerRepository(players),
    links,
    email,
  );
  return { service, email, tokens };
}

describe("LoginRequestService.requestLink", () => {
  it("emails a one-time link to an active player's address on file", async () => {
    const { service, email, tokens } = setup([player()]);
    await service.requestLink("  TYLER@example.com ", "https://team.example/");

    expect(email.sent).toHaveLength(1);
    expect(email.sent[0]?.to).toBe("tyler@example.com");
    expect(email.sent[0]?.text).toMatch(
      /https:\/\/team\.example\/auth\/link\/[A-Za-z0-9_-]+/,
    );
    expect(tokens.hashes.size).toBe(1);
  });

  it("sends nothing for unknown, inactive, or email-less players", async () => {
    const { service, email } = setup([
      player({ id: "p2", email: "inactive@example.com", active: false }),
      player({ id: "p3", email: null }),
    ]);

    await service.requestLink("inactive@example.com", "https://team.example");
    await service.requestLink("missing@example.com", "https://team.example");
    await service.requestLink("", "https://team.example");

    expect(email.sent).toHaveLength(0);
  });
});
