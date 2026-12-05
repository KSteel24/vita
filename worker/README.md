# Vita Push-Server (Cloudflare Worker)

Sendet Erinnerungen per Web-Push, auch wenn die App geschlossen ist.

- `POST /sync`: Gerät meldet Push-Abo und kommende Termine (Zeitstempel, neutraler Titel/Text). `POST /unsubscribe`: löscht das Gerät. `GET /vapid`: öffentlicher Schlüssel.
- Cron `* * * * *` sendet fällige Termine (Verschlüsselung nach RFC 8291, VAPID nach RFC 8292, siehe `push.js`).
- Gespeichert wird in einem KV-Eintrag nur: Push-Adresse, Abo-Schlüssel, Termine. Keine Namen, Mengen oder Gesundheitsdaten. Der VAPID-Schlüssel wird beim ersten Aufruf im Worker erzeugt und verlässt ihn nie.
- Schutz: nur Push-Dienste von Apple, Google, Mozilla und Microsoft als Ziel, CORS auf die App-Herkunft, Größen- und Geräte-Limits.
- Veröffentlichen: Module `index.js` und `push.js` per Cloudflare-API hochladen, KV-Bindung `KV`, Cron-Zeitplan setzen. Der API-Token wird nie im Repo gespeichert.
