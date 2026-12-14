# Kegtron

Überwachen Sie Ihre [Kegtron](https://www.home-assistant.io/integrations/kegtron/)-Bierfässer in Gladys: Restmenge, ausgeschenkte Menge und Fassstatus, je Fassanschluss.

## Funktionsweise

Ein Kegtron spricht nur Bluetooth LE, das der Container der Integration nicht erreicht. Ein **lokales Gateway** (ESP32-Bluetooth-Proxy, Raspberry Pi...) dekodiert die Kegtron-Meldungen und sendet die Messwerte an einen Webhook der Integration. Diese legt pro Fassanschluss ein Gerät an. Alles bleibt in Ihrem Netz, außer dem Webhook-Relay.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und den Store für externe Integrationen.
2. Suchen Sie **Kegtron** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist.

## Konfiguration

1. Der Webhook läuft über **Gladys Plus**: Fügen Sie Ihren Gladys-Plus-Open-API-Schlüssel im Block „Gladys-Plus-Webhooks“ der Konfiguration ein. Gladys zeigt die öffentliche URL des Webhooks `readings`.
2. Stellen Sie die **Schwelle für fast leeres Fass** ein (Standard 10 %): darunter gilt das Fass als „low“.
3. Konfigurieren Sie Ihr Gateway so, dass es die Messwerte per POST an diese URL sendet, als JSON in Millilitern (ein Messwert oder `{ "readings": [...] }`):

```json
{
  "mac": "aa:bb:cc:dd:ee:ff",
  "port": 1,
  "name": "IPA",
  "size_ml": 19000,
  "start_ml": 19000,
  "dispensed_ml": 2500
}
```

`name` und `size_ml` sind optional (`size_ml` ist standardmäßig `start_ml`). Die Restmenge ist `start_ml - dispensed_ml`.

## Verwendung

Der erste Messwert eines Anschlusses lässt das Fass im Tab **Erkennung** erscheinen. Jedes Fass hat: Restmenge, ausgeschenkte Menge, Fassgröße (ml), Restprozent und Status (`ok`, `low`, `empty`).

## Szenen und Dashboards

- **Auslöser**: _Bier gezapft_ (`keg_poured`), _Fass fast leer_ (`keg_low`) und _Fass leer_ (`keg_empty`), ein Ereignis pro Änderung, mit Fassname, Restmenge und Prozent als Variablen.
- **Aktion**: _Fassstatus lesen_ (`get_keg_status`) liefert Restmenge, ausgeschenkte Menge, Prozent und Status.
- **Widget**: _Fässer_ zeigt je Fass eine Live-Anzeige und eine Statuszeile.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-kegtron/issues).
