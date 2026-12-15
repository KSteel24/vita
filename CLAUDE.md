# Vita: Hinweise für jede neue Sitzung

Lies zuerst `PROJECT.md` (Überblick, Bausteine, Stand, offene Aufgaben). Halte sie aktuell, wenn sich etwas Wesentliches ändert.

Regeln:
- Oberfläche auf Deutsch, Local-first, keine Telemetrie, keine Fremd-Skripte oder CDNs, Daten bleiben auf dem Gerät.
- Design "Aura": clean, zentriert, symmetrisch, keine Kapsel-Buttons, Nebensächliches hinter "Mehr", weiße Akzente (kein gelbes Leuchten).
- Neue UI-Ideen zuerst als 3 Vorschläge mit Mockup zeigen, dann bauen.
- Vor jedem Erfolgsanspruch prüfen: `npx tsc -b`, `npx eslint src`, `npx vitest run`, `npx vite build`, bei UI Playwright.
- Vor jedem Commit den gestagten Diff auf Schlüssel, Tokens und persönliche Daten prüfen. Der Cloudflare-Token steht nie im Repo.
