# Vita: Projektübersicht

Installierbare, offline nutzbare Fitness-PWA mit deutscher Oberfläche (Schritte, Kalorien, Wasser, Supplements, Schlaf). Alle Daten bleiben auf dem Gerät.

Ausführliche Fassung mit Push-Diagramm: Claude-Doc "Vita: Fitness-PWA" (Artefakt-Liste des Besitzers, Link: https://claude.ai/artifact/Nd4yfejNpcU9EiX1JXMRPu).

## Prinzipien
- Lokal zuerst, keine Telemetrie, keine Fremd-Skripte oder CDNs, strikte CSP (`vite.config.ts`).
- Design "Aura": Farbverlauf je Modus, weiße Punktmatrix-Zahl, Glas-Kacheln, Nebensächliches hinter "Mehr", zentriert, keine Kapsel-Buttons.
- Stack: React 19, TypeScript strikt, Vite 8, Tailwind 4, Zustand, Dexie 4, Framer Motion, vite-plugin-pwa. Deploy: GitHub Pages bei Push auf `main`.

## Bausteine
| Bereich | Ort |
|---|---|
| Bogen-Rad (Navigation) | `src/components/ui/NavBar.tsx` |
| Moduswechsel per Wisch | `src/core/modeSwipe.ts` |
| Pixel-Auflösung, Form aus SVG-Geometrie | `src/core/pixelRain.ts`, `src/core/takeFx.ts`, `src/core/takeAction.ts` |
| Tipp aufs aktive Symbol (Wasser, Schritte, Essen, Schlaf, Supplements) | `registerTake` in den jeweiligen Seiten |
| Erinnerungen lokal | `src/core/notifications/useReminders.ts` |
| Hintergrund-Erinnerungen per Web-Push | `src/core/notifications/push.ts`, `src/sw.ts`, `worker/` |

## Push-Server (Cloudflare Worker, `worker/`)
Cron jede Minute, KV-Speicher mit Index (nur ein Schlüssel je Minute gelesen), Verschlüsselung nach RFC 8291, VAPID nach RFC 8292. Der Server kennt nur Push-Adresse und neutrale Termine. Details: `worker/README.md`. Der API-Token liegt nur in den Umgebungseinstellungen, nie im Repo. Er läuft am 2027-03-05 ab.

## Stand (2026-12-15)
Alle Modi laufen; geprüft mit 66 Unit-Tests, tsc, eslint und Playwright (simuliertes iPhone). Auf dem iPhone bestätigt: Testpush bei geschlossener App.

## Offen
- [ ] Pixel-Form je Symbol (Tropfen, Besteck, Mond, Pille) auf dem iPhone prüfen
- [ ] Wasser-Erinnerung zur festen Uhrzeit auf dem iPhone prüfen
- [ ] Haptik auf iOS, Rad-Ziehen, Ring-Wisch am Gerät bestätigen
- [ ] Lesbarkeit der Navigation über scrollendem Inhalt
- [ ] Sheet-Kopf zentrieren; Essensliste ggf. wieder nach Mahlzeit gruppieren
- [ ] Toten Code entfernen (TickDial, Blob, Surface, alte Pill-CSS); README ergänzen
- [ ] Cloudflare-Token vor 2027-03-05 erneuern
- [ ] Weitere Eintrags-Animationen je Modus (je 3 Vorschläge mit Mockup vorab)
