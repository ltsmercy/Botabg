require("dotenv").config();
const { Client, GatewayIntentBits, Partials } = require("discord.js");
const mongoose = require("mongoose");
const { createApp } = require("./web/app");
const { registerLogEvents } = require("./bot/log-events");

async function main() {
  const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "MONGODB_URI", "SESSION_SECRET"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`);

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("[MongoDB] Conectado");
  console.log(`[BOT VERSION] ${require("../package.json").version} - OAuth2 MongoDB State Store`);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
    partials: [Partials.GuildMember]
  });

  registerLogEvents(client);
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === "panel") {
      const url = `http://127.0.0.1:${process.env.PORT || 3000}/dashboard`;
      await interaction.reply({
        content: `Abre la dashboard para administrar tus servidores: ${url}`,
        ephemeral: true
      }).catch((error) => console.error("[Commands] Error en /panel:", error));
    }
  });
  client.once("clientReady", () => console.log(`[Discord] Conectado como ${client.user.tag}`));
  await client.login(process.env.DISCORD_TOKEN);

  const app = createApp(client);
  const port = Number(process.env.PORT || 3000);
  app.listen(port, "0.0.0.0", () => console.log(`[Dashboard] http://127.0.0.1:${port}`));
}

main().catch((error) => {
  console.error("[Inicio] Error fatal:", error);
  process.exit(1);
});
