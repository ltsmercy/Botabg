require("dotenv").config();
const fs = require("node:fs");
const path = require("node:path");
const { REST, Routes } = require("discord.js");

function walk(dir) {
  let files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) files = files.concat(walk(full));
    else if (entry.isFile() && entry.name.endsWith(".js")) files.push(full);
  }
  return files;
}

async function main() {
  const token = process.env.DISCORD_TOKEN;
  const clientId = process.env.DISCORD_CLIENT_ID;
  const guildId = process.env.DISCORD_GUILD_ID || process.env.GUILD_ID;
  if (!token || !clientId) throw new Error("Faltan DISCORD_TOKEN o DISCORD_CLIENT_ID en las variables de entorno.");

  const rest = new REST({ version: "10" }).setToken(token);
  const bot = await rest.get(Routes.user());
  if (bot.id !== clientId) {
    throw new Error(`DISCORD_CLIENT_ID no coincide con el bot del token. Token pertenece a ${bot.username} (${bot.id}), pero DISCORD_CLIENT_ID=${clientId}. Usa el ID de aplicación del mismo bot.`);
  }

  const dir = path.join(__dirname, "..", "src", "commands");
  const files = walk(dir);
  const commands = files.map(file => {
    const mod = require(file);
    if (!mod.data || typeof mod.data.toJSON !== "function") throw new Error(`Comando inválido: ${path.relative(dir, file)}`);
    const json = mod.data.toJSON();
    if (!json.name || !json.description) throw new Error(`Comando sin nombre/descripción: ${path.relative(dir, file)}`);
    return json;
  });
  const names = commands.map(c => c.name);
  const duplicates = names.filter((n, i) => names.indexOf(n) !== i);
  if (duplicates.length) throw new Error(`Comandos duplicados: ${[...new Set(duplicates)].join(", ")}`);
  if (!names.includes("help")) throw new Error("El archivo src/commands/general/help.js no está siendo cargado o no exporta el comando /help.");
  if (commands.length > 100) throw new Error(`Discord permite hasta 100 comandos Slash globales; encontrados: ${commands.length}.`);

  const route = guildId ? Routes.applicationGuildCommands(clientId, guildId) : Routes.applicationCommands(clientId);
  const scope = guildId ? `servidor ${guildId} (registro inmediato)` : "global (puede tardar hasta una hora en propagarse)";
  console.log(`Bot validado: ${bot.username} (${bot.id})`);
  console.log(`Registrando ${commands.length} comandos en alcance ${scope}.`);
  console.log(`Comando /help incluido: ${names.includes("help") ? "SÍ" : "NO"}`);
  await rest.put(route, { body: commands });

  const registered = await rest.get(route);
  const help = registered.find(command => command.name === "help");
  if (!help) throw new Error("Discord respondió al registro, pero /help no aparece en la lista recuperada. Revisa permisos, aplicación e ID del servidor.");
  console.log(`✅ Registro confirmado por Discord: ${registered.length} comandos.`);
  console.log(`✅ /help confirmado. ID de comando: ${help.id}.`);
  if (!guildId) console.log("ℹ️ Registro global: si no aparece todavía, espera la propagación. Para probar al instante, define DISCORD_GUILD_ID con el ID del servidor y vuelve a ejecutar npm run deploy.");
}

main().catch(error => {
  console.error("❌ Error al registrar comandos:", error);
  process.exitCode = 1;
});
