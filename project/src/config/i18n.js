const dictionaries = {
  es: { dashboard: "Panel principal", selectServer: "Selecciona un servidor", language: "Idioma", logChannel: "Canal de registros", save: "Guardar cambios", saved: "Configuración guardada", login: "Iniciar sesión con Discord", logout: "Cerrar sesión", noServers: "No hay servidores administrables disponibles." },
  en: { dashboard: "Dashboard", selectServer: "Select a server", language: "Language", logChannel: "Log channel", save: "Save changes", saved: "Settings saved", login: "Login with Discord", logout: "Log out", noServers: "No manageable servers are available." },
  it: { dashboard: "Pannello principale", selectServer: "Seleziona un server", language: "Lingua", logChannel: "Canale dei log", save: "Salva modifiche", saved: "Impostazioni salvate", login: "Accedi con Discord", logout: "Esci", noServers: "Nessun server amministrabile disponibile." }
};
function t(language, key) {
  const lang = dictionaries[language] ? language : "es";
  return dictionaries[lang][key] || dictionaries.es[key] || key;
}
module.exports = { dictionaries, t };
