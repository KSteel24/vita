# Vita Push-Server (Cloudflare Worker)

Sendet Erinnerungen per Web-Push, auch wenn die App geschlossen ist.

- `POST /sync`: Gerät meldet Push-Abo und kommende Termine (Zeitstempel, neutraler Titel/Text). `POST /unsubscribe`: löscht das Gerät. `GET /vapid`: öffentlicher Schlüssel.
- Cron `* * * * *` sendet fällige Termine (Verschlüsselung nach RFC 8291, VAPID nach RFC 8292, siehe `push.js`).
- Gespeichert wird je Gerät ein KV-Eintrag `dev:<id>` (gleichzeitige Syncs überschreiben sich nicht) mit nur: Push-Adresse, Abo-Schlüssel, Termine, Zeitpunkt der letzten Meldung. Ein Index `idx` (je Gerät: nächster Termin, letzte Meldung) sorgt dafür, dass der Minuten-Cron nur diesen einen Schlüssel liest und Geräte nur öffnet, wenn etwas fällig ist. Jede volle Stunde baut der Cron den Index aus einer vollständigen Liste neu auf (heilt Wettlauf-Fehler) und löscht Geräte, die 30 Tage nichts gemeldet haben, sowie migriert das alte Format. Das hält den Verbrauch weit unter den Free-Limits von Cloudflare KV (1000 Listen-, 1000 Schreib-, 100000 Leseoperationen pro Tag); alte Einzel-Einträge (`state`) werden beim ersten Cron-Lauf umgezogen. Keine Namen, Mengen oder Gesundheitsdaten. Der VAPID-Schlüssel wird beim ersten Aufruf im Worker erzeugt und verlässt ihn nie.
- Schutz: nur Push-Dienste von Apple, Google, Mozilla und Microsoft als Ziel, Schreibzugriffe nur mit der App-Herkunft im `Origin`-Header (sonst 403), Größen- und Geräte-Limits. Ist das Limit von 20 Geräten erreicht, verdrängt eine neue Meldung das am längsten stille Gerät, statt alle auszusperren.
- Grenze: Es gibt kein Konto. Wer den `Origin`-Header fälscht und echte Push-Adressen besitzt, kann Plätze belegen und das älteste Gerät verdrängen. Eine echte Authentifizierung bräuchte ein Konto und widerspricht dem Local-first-Ziel.
- Veröffentlichen: Module `index.js` und `push.js` per Cloudflare-API hochladen, KV-Bindung `KV`, Cron-Zeitplan setzen. Der API-Token wird nie im Repo gespeichert.
