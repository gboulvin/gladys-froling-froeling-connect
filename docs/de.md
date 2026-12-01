# Fröling (froeling-connect)

Überwachen Sie Ihre Fröling-Holz- und Pelletkessel über die Fröling-Connect-Cloud.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **Fröling (froeling-connect)** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Reiter **Konfiguration** und geben Sie Benutzername und Passwort Ihres Fröling-Connect-Kontos ein (das der Fröling-Connect-App oder von connect-web.froeling.com). Optional können Sie das Aktualisierungsintervall ändern (standardmäßig 300 s, mindestens eine Minute). Speichern Sie und klicken Sie auf **Verbindung testen**: Die Integration meldet, wie viele Kessel sie gefunden hat.

Die Integration nutzt ausschließlich die **Cloud** von Fröling (keine lokale Verbindung) und schreibt nie auf Ihren Kessel: Sie liest nur Daten. Ihr Passwort bleibt in Gladys und wird nur an Fröling gesendet.

## Verwendung

Starten Sie unter **Integrationen** eine Suche: Jeder Kessel des Kontos wird als Gerät angeboten. Seine Sensoren werden nach den Angaben des Fröling-Portals angelegt (Temperaturen, Betriebsstunden, Leistung, Betriebszustand...) und im gewählten Intervall aktualisiert. Werte mit unbekannter Einheit werden ignoriert. Fügen Sie die Geräte Ihren Dashboards hinzu und verwenden Sie sie in Szenen.

## Szenen und Dashboards

**Auslöser**

- **Kesselstatus geändert**: Der von Fröling gemeldete Status hat sich geändert (Filter nach Kessel). Variablen: Name, neuer und vorheriger Status.
- **Kesselmeldung**: Fröling hat einen neuen Alarm, Fehler, eine Warnung oder Information gesendet (Filter nach Kessel und Typ). Variablen: Kesselname, Typ, Betreff, Meldungsnummer.

Beim Start der Integration bereits vorhandene Meldungen lösen nichts aus.

**Aktion**

- **Kesseldaten aktualisieren**: Liest die Cloud sofort. Ausgaben: Anzahl der gefundenen Kessel, ungelesene Meldungen.

**Widget**

- **Kesselstatus**: Live-Temperaturen, Status jedes Kessels, ungelesene Meldungen und eine Schaltfläche **Aktualisieren**.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-froling-froeling-connect/issues).
