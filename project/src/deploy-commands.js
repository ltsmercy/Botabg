require("dotenv").config();
const { REST, Routes } = require("discord.js");
const commands = require("./bot/commands");

async function deploy() {
  if (!process.env.DISCORD_TOKEN || !process.env.DISCORD_CLIENT_ID) {
    throw new Error("Configura DISCORD_TOKEN y DISCORD_CLIENT_ID en .env");
  }
  const rest = new REST({ version: "10" }).setToken(process.env.DISCORD_TOKEN);
  await rest.put(Routes.applicationCommands(process.env.DISCORD_CLIENT_ID), {
    body: commands.map((command) => command.toJSON())
  });
  console.log("[Commands] Comandos globales registrados.");
}
deploy().catch((error) => { console.error(error); process.exit(1); });
