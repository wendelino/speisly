import { LEGAL_ADDRESS, LEGAL_EMAIL, LEGAL_NAME } from "astro:env/server";

export type Controller = {
  name: string;
  address: string[];
  email: string | undefined;
};

/**
 * Verantwortlicher aus der Umgebung (env-schema.mjs), Anschrift mit Kommas.
 * Ohne Name und Anschrift `null`: Die Datenschutzerklärung nennt dann nur
 * Speisly und das Kontaktformular.
 */
export function legalController(): Controller | null {
  if (!(LEGAL_NAME && LEGAL_ADDRESS)) {
    return null;
  }
  return {
    name: LEGAL_NAME,
    address: LEGAL_ADDRESS.split(",")
      .map((part) => part.trim())
      .filter(Boolean),
    email: LEGAL_EMAIL,
  };
}
