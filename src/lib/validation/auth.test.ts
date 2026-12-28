import { describe, expect, it } from "vitest";
import { authInputSchemas } from "@/lib/validation/auth";

describe("server authentication input schemas", () => {
  it("accepts a valid registration and rejects short passwords", () => {
    expect(authInputSchemas["/sign-up/email"].safeParse({
      name: "Nadia",
      email: "nadia@example.test",
      password: "closet-password-1",
    }).success).toBe(true);
    expect(authInputSchemas["/sign-up/email"].safeParse({
      name: "Nadia",
      email: "nadia@example.test",
      password: "short",
    }).success).toBe(false);
  });

  it("strips client supplied roles during registration", () => {
    const parsed = authInputSchemas["/sign-up/email"].safeParse({
      name: "Nadia",
      email: "nadia@example.test",
      password: "closet-password-1",
      roles: ["ADMIN"],
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect("roles" in parsed.data).toBe(false);
  });
});
