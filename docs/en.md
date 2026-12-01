# Fröling (froeling-connect)

Monitor your Fröling wood and pellet boilers from the Fröling Connect cloud.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **Fröling (froeling-connect)** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab and enter the username and password of your Fröling Connect account (the one of the Fröling Connect app or of connect-web.froeling.com). Optionally change the refresh interval (300 s by default, one minute minimum). Save, then click **Test the connection**: the integration tells how many boilers it found.

The integration reaches the Fröling **cloud** only (no local connection) and never writes to your boiler: it only reads data. Your password stays in Gladys and is only sent to Fröling.

## Usage

In **Integrations**, run a scan: each boiler of the account is offered as a device. Its sensors are created from what the Fröling portal reports (temperatures, operating hours, power, operating state...) and refreshed at the chosen interval. Values with an unit the integration does not know are ignored. Add the devices to your dashboards and use them in your scenes.

## Scenes and dashboards

**Triggers**

- **Boiler status changed**: the status reported by Fröling changed (filter by boiler). Variables: name, new and previous status.
- **Boiler notification**: Fröling sent a new alarm, error, warning or information (filter by boiler and type). Variables: boiler name, type, subject, notification number.

Notifications already present when the integration starts do not fire anything.

**Action**

- **Refresh the boiler data**: reads the cloud now. Outputs: number of boilers found, unread notifications.

**Widget**

- **Boiler status**: live temperatures, status of each boiler, unread notifications, and a **Refresh now** button.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-froling-froeling-connect/issues).
