# Roadmap

Offene Punkte. Jeder Schritt bekommt einen eigenen Branch und einen eigenen PR.

## Offen

- [ ] **Impressum mit Name und ladungsfähiger Anschrift** (§ 5 DDG). Schritt 2: Vorerst nennt `/impressum` nur das Kontaktformular und die DSA-Kontaktstelle (`src/components/legal/imprint-de.astro`, `imprint-en.astro`). Dann auch `LEGAL_NAME`/`LEGAL_ADDRESS` zur Pflicht machen (`env-schema.mjs`).
- [ ] **Übersetzungen von Muttersprachlern gegenlesen lassen** (v. a. ar, zh, uk, tr; Install-Anleitung: Button-Namen der Browser).

## Erledigt

- 1a – Konfiguration nur über Umgebungsvariablen, alles zur Laufzeit (`env-schema.mjs`)
- 1b – Image in GitHub Actions, Deploy per Docker Compose in Dokploy, Rollback von Hand (README „Deployment“)
- 1c – Tech-Stack geprüft, kein Wechsel ([perf-stack.md](perf-stack.md))
- 2 – Datenschutzerklärung, IP-Hash per HMAC, Meldefunktion (DSA)
- 3 – Datenpipeline: Text je Ausgabe, Gerichtsschlüssel, Zuordnung neuer Texte ([datenpipeline.md](datenpipeline.md))
- 4 – Mehrsprachigkeit: Oberfläche ([i18n.md](i18n.md)) und Gerichtsnamen ([gerichte-uebersetzen.md](gerichte-uebersetzen.md))
