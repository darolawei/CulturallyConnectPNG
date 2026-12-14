import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
const keyLength = 64;
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 };
const dummySalt = randomBytes(16).toString("hex");

function passwordKey(password: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, keyLength, scryptOptions, (error, key) => {
      if (error) reject(error);
      else resolve(key);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const key = await passwordKey(password, salt);
  return `${salt}:${key.toString("hex")}`;
}

export async function verifyPassword(password: string, hash?: string | null): Promise<boolean> {
  const match = hash?.match(/^([a-f0-9]{32}):([a-f0-9]{128})$/);
  const key = await passwordKey(password, match?.[1] ?? dummySalt);
  return !!match && timingSafeEqual(key, Buffer.from(match[2]!, "hex"));
}
