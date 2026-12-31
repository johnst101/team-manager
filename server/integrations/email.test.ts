import { afterEach, describe, expect, it, vi } from "vitest";
import { SmtpEmailSender } from "./email";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("SmtpEmailSender without SMTP configured", () => {
  it("logs the message/link in development", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("NODE_ENV", "development");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await new SmtpEmailSender().send({
      to: "tyler@example.com",
      subject: "Login",
      text: "http://localhost:3000/auth/link/SECRET",
    });
    const logged = warn.mock.calls.flat().join("\n");
    expect(logged).toContain("SECRET");
  });

  it("does not log the message/link in production", async () => {
    vi.stubEnv("SMTP_HOST", "");
    vi.stubEnv("NODE_ENV", "production");
    const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
    await new SmtpEmailSender().send({
      to: "tyler@example.com",
      subject: "Login",
      text: "http://localhost:3000/auth/link/SECRET",
    });
    const logged = warn.mock.calls.flat().join("\n");
    expect(logged).not.toContain("SECRET");
    expect(logged).toContain("dropped");
  });
});
