// -----------------------------------------------------------------------------
// Manifest actions: buttons of the Configuration screen. The message resolved
// by a handler is shown under the button.
// -----------------------------------------------------------------------------

import { hasCredentials } from './config.js';

const messages = {
  missing: {
    en: 'Enter your Fröling Connect username and password first, then save.',
    fr: "Saisissez d'abord l'identifiant et le mot de passe Fröling Connect, puis enregistrez.",
    de: 'Geben Sie zuerst Benutzername und Passwort von Fröling Connect ein und speichern Sie.',
    es: 'Introduzca primero el usuario y la contraseña de Fröling Connect y guarde.',
  },
  auth: {
    en: 'Fröling refused the username or password.',
    fr: "Fröling a refusé l'identifiant ou le mot de passe.",
    de: 'Fröling hat Benutzername oder Passwort abgelehnt.',
    es: 'Fröling ha rechazado el usuario o la contraseña.',
  },
  network: {
    en: 'The Fröling cloud could not be reached, try again later.',
    fr: "Le cloud Fröling n'a pas pu être joint, réessayez plus tard.",
    de: 'Die Fröling-Cloud war nicht erreichbar, versuchen Sie es später erneut.',
    es: 'No se pudo contactar con la nube de Fröling, inténtelo más tarde.',
  },
};

const connected = (count) => ({
  en: `Connected: ${count} boiler(s) found.`,
  fr: `Connecté : ${count} chaudière(s) trouvée(s).`,
  de: `Verbunden: ${count} Kessel gefunden.`,
  es: `Conectado: ${count} caldera(s) encontrada(s).`,
});

/** Handler of the `test_connection` action. */
export async function testConnection(service, config) {
  if (!hasCredentials(config)) {
    return messages.missing;
  }
  try {
    const snapshot = await service.refresh(config, { force: true });
    return connected(snapshot.boilers.length);
  } catch (err) {
    return messages[err.kind] ?? messages.network;
  }
}
