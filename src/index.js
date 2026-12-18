require("dotenv").config();
const { Client, GatewayIntentBits, Partials } = require("discord.js");
const mongoose = require("mongoose");
const { createApp } = require("./web/app");
const { registerLogEvents } = require("./bot/log-events");
const { getGuildAccess } = require("./services/permissions");

async function main() {
  const required = ["DISCORD_TOKEN", "DISCORD_CLIENT_ID", "DISCORD_CLIENT_SECRET", "MONGODB_URI", "SESSION_SECRET"];
  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) throw new Error(`Faltan variables de entorno: ${missing.join(", ")}`);

  await mongoose.connect(process.env.MONGODB_URI);
  console.log("[MongoDB] Conectado");
  console.log(`[BOT VERSION] ${require("../package.json").version} - Central permissions and searchable audit log`);

  const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers],
    partials: [Partials.GuildMember]
  });

  registerLogEvents(client);
  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === "panel") {
      if (!interaction.guildId) {
        return interaction.reply({ content: "Este comando solo se puede usar dentro de un servidor.", flags: 64 });
      }
      const access = await getGuildAccess(client, interaction.guildId, interaction.user.id, interaction.memberPermissions);
      if (!access.isModerator) {
        return interaction.reply({ content: "No tienes acceso al panel. Necesitas Administrar servidor o un rol administrador/moderador configurado.", flags: 64 });
      }
      const baseUrl = String(process.env.DASHBOARD_URL || `http://127.0.0.1:${process.env.PORT || 3000}`).replace(/\/+$/, "");
      const url = `${baseUrl}/dashboard`;
      await interaction.reply({
        content: `Abre el panel para administrar tus servidores: ${url}`,
        flags: 64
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
