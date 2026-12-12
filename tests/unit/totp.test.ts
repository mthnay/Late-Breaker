import { describe, expect, it } from "vitest";
import {
  base32Decode,
  base32Encode,
  hashRecoveryCode,
  hotp,
  newRecoveryCodes,
  newTotpSecret,
  openSecret,
  otpauthUri,
  sealSecret,
  verifyTotp,
} from "@/lib/totp";

// RFC 6238 appendix B: SHA-1 secret "12345678901234567890", 8-digit codes. Ours are the last 6 digits.
const RFC_SECRET = base32Encode(Buffer.from("12345678901234567890"));
const RFC_VECTORS: [number, string][] = [
  [59, "94287082"],
  [1111111109, "07081804"],
  [1111111111, "14050471"],
  [1234567890, "89005924"],
  [2000000000, "69279037"],
];

describe("base32", () => {
  it("round-trips", () => {
    const buf = Buffer.from([0, 1, 2, 250, 251, 252, 253, 254, 255, 17]);
    expect(base32Decode(base32Encode(buf))).toEqual(buf);
  });
  it("matches RFC 4648 test vector", () => {
    expect(base32Encode(Buffer.from("foobar"))).toBe("MZXW6YTBOI");
    expect(base32Decode("mzxw 6ytb oi").toString()).toBe("foobar");
  });
  it("rejects invalid characters", () => {
    expect(() => base32Decode("MZ1W")).toThrow();
  });
});

describe("TOTP", () => {
  it.each(RFC_VECTORS)("RFC 6238 at t=%i", (t, code) => {
    expect(hotp(RFC_SECRET, Math.floor(t / 30))).toBe(code.slice(-6));
  });

  it("accepts the current and adjacent steps, then refuses reuse", () => {
    const secret = newTotpSecret();
    const now = 1_800_000_000_000;
    const step = Math.floor(now / 30_000);
    expect(verifyTotp(secret, hotp(secret, step), 0, now)).toBe(step);
    expect(verifyTotp(secret, hotp(secret, step - 1), 0, now)).toBe(step - 1);
    expect(verifyTotp(secret, hotp(secret, step + 1), 0, now)).toBe(step + 1);
    expect(verifyTotp(secret, hotp(secret, step + 2), 0, now)).toBeNull();
    // Already used: lastStep = step
    expect(verifyTotp(secret, hotp(secret, step), step, now)).toBeNull();
    expect(verifyTotp(secret, hotp(secret, step + 1), step, now)).toBe(step + 1);
  });

  it("ignores spaces and rejects malformed input", () => {
    const secret = newTotpSecret();
    const now = Date.now();
    const code = hotp(secret, Math.floor(now / 30_000));
    expect(verifyTotp(secret, `${code.slice(0, 3)} ${code.slice(3)}`, 0, now)).not.toBeNull();
    expect(verifyTotp(secret, "12345", 0, now)).toBeNull();
    expect(verifyTotp(secret, "abcdef", 0, now)).toBeNull();
  });

  it("builds an otpauth URI", () => {
    const uri = otpauthUri("ABC", "ali", "Late Breaker");
    expect(uri).toBe("otpauth://totp/Late%20Breaker%3Aali?secret=ABC&issuer=Late%20Breaker&algorithm=SHA1&digits=6&period=30");
  });
});

describe("recovery codes", () => {
  it("are unique, readable and hashed case-insensitively", () => {
    const codes = newRecoveryCodes();
    expect(codes).toHaveLength(8);
    expect(new Set(codes).size).toBe(8);
    for (const c of codes) expect(c).toMatch(/^[a-z2-9]{5}-[a-z2-9]{5}$/);
    expect(hashRecoveryCode(codes[0].toUpperCase())).toBe(hashRecoveryCode(codes[0]));
    expect(hashRecoveryCode(codes[0].replace("-", ""))).toBe(hashRecoveryCode(codes[0]));
  });
});

describe("secret at rest", () => {
  const key = "x".repeat(40);
  it("round-trips and does not leak the plain text", () => {
    const sealed = sealSecret("JBSWY3DPEHPK3PXP", key);
    expect(sealed).not.toContain("JBSWY3DPEHPK3PXP");
    expect(openSecret(sealed, key)).toBe("JBSWY3DPEHPK3PXP");
  });
  it("fails closed on a wrong key or tampering", () => {
    const sealed = sealSecret("JBSWY3DPEHPK3PXP", key);
    expect(openSecret(sealed, "y".repeat(40))).toBeNull();
    const parts = sealed.split(".");
    parts[2] = parts[2].slice(0, -2) + (parts[2].endsWith("A") ? "BB" : "AA");
    expect(openSecret(parts.join("."), key)).toBeNull();
    expect(openSecret("garbage", key)).toBeNull();
  });
});
