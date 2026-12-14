# Kegtron

Monitor your [Kegtron](https://www.home-assistant.io/integrations/kegtron/) beer kegs in Gladys: remaining volume, served volume and keg status, per keg port.

## How it works

A Kegtron only speaks Bluetooth LE, which the integration container cannot reach. A **local gateway** (an ESP32 Bluetooth proxy, a Raspberry Pi...) decodes the Kegtron advertisements and sends the readings to a webhook of this integration. The integration then creates one device per keg port. Everything stays on your network, except the webhook relay.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Kegtron** and click **Install**.
3. Wait for the container to start.

## Configuration

1. The webhook is relayed by **Gladys Plus**: paste your Gladys Plus Open API key in the "Gladys Plus webhooks" block of the Configuration tab. Gladys shows the public URL of the `readings` webhook.
2. Set the **low keg threshold** (default 10 %): under it, a keg is "low".
3. Configure your gateway to POST the readings to that URL, as JSON in millilitres (one reading, or `{ "readings": [...] }`):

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

`name` and `size_ml` are optional (`size_ml` defaults to `start_ml`). Remaining volume is `start_ml - dispensed_ml`.

## Usage

The first reading of a port makes the keg appear in the **Discovery** tab. Each keg has: remaining volume, served volume, keg size (ml), remaining percentage and status (`ok`, `low`, `empty`).

## Scenes and dashboards

- **Triggers**: _Beer poured_ (`keg_poured`), _Keg running low_ (`keg_low`) and _Keg empty_ (`keg_empty`), one event per change, with the keg name, remaining volume and percentage as variables.
- **Action**: _Get keg status_ (`get_keg_status`) returns the remaining volume, served volume, percentage and status.
- **Widget**: _Kegs_ shows a live gauge and a status row per keg.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-kegtron/issues).
