# Fröling (froeling-connect)

Monitor your Fröling wood and pellet boilers from the Fröling Connect cloud: temperatures, operating state and notifications, with scene triggers, a scene action and a dashboard widget.

_Intégration Fröling (froeling-connect) pour Gladys Assistant._

An external integration for [Gladys Assistant](https://gladysassistant.com), built with the official SDK [`@gladysassistant/integration-sdk`](https://github.com/GladysAssistant/integration-sdk-js) (`^0.16.1`), from the [official JavaScript template](https://github.com/GladysAssistant/integration-template-js).

> Status: in development. Cloud only, read-only. Follow the progress in the [issues](https://github.com/gboulvin/gladys-froling-froeling-connect/issues).

## Install

From Gladys: **Integrations** → external integrations store → **Fröling (froeling-connect)** → **Install**.

User documentation: [English](docs/en.md) · [Français](docs/fr.md) · [Deutsch](docs/de.md) · [Español](docs/es.md).

## Develop

```bash
npm install
npm test
npm run lint
npm run format:check
```

Edit in the browser: https://github.dev/gboulvin/gladys-froling-froeling-connect · Open in a codespace: https://codespaces.new/gboulvin/gladys-froling-froeling-connect

The Docker image is published by the **Release** workflow as `ghcr.io/gboulvin/gladys-froling-froeling-connect:1.0.0`. SDK reference: [SDK README](https://github.com/GladysAssistant/integration-sdk-js#readme). Manifest and release process: [template README](https://github.com/GladysAssistant/integration-template-js#readme).

## License

[Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0)
