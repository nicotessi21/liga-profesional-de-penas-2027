import "server-only";
import { createHmac } from "node:crypto";

function getDniSecret() {
  const secret = process.env.DNI_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("DNI_AUTH_SECRET debe configurarse en el servidor con al menos 32 caracteres.");
  }
  return secret;
}

export function normalizeDni(value: unknown) {
  if (typeof value !== "string") return null;
  const dni = value.replace(/\D/g, "");
  return /^\d{7,8}$/.test(dni) ? dni : null;
}

export function dniHash(dni: string) {
  return createHmac("sha256", getDniSecret())
    .update(`lpdp:dni-hash:v1:${dni}`)
    .digest("hex");
}

export function dniLoginEmail(dni: string) {
  const identifier = createHmac("sha256", getDniSecret())
    .update(`lpdp:auth-email:v1:${dni}`)
    .digest("hex");
  return `${identifier}@login.lpdp.invalid`;
}
