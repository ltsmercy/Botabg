const LogEntry = require("../models/LogEntry");
const GuildConfig = require("../models/GuildConfig");

async function record(client, guild, event, userId, details) {
  try {
    const config = await GuildConfig.findOne({ guildId: guild.id });
    await LogEntry.create({ guildId: guild.id, event, userId, details });
    if (config?.logChannelId) {
      const channel = await client.channels.fetch(config.logChannelId).catch(() => null);
      if (channel?.isTextBased()) {
        await channel.send({ content: `**${event}** · ${details || "Sin detalles"}` }).catch(() => null);
      }
    }
  } catch (error) {
    console.error("[Logs] No se pudo registrar el evento:", error.message);
  }
}

function registerLogEvents(client) {
  client.on("guildMemberAdd", (member) =>
    record(client, member.guild, "member_join", member.id, `${member.user.tag} se unió al servidor.`));
  client.on("guildMemberRemove", (member) =>
    record(client, member.guild, "member_leave", member.id, `${member.user?.tag || member.id} salió del servidor.`));
}
module.exports = { registerLogEvents };
