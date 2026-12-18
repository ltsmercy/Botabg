const { AuditLogEvent } = require("discord.js");
const LogEntry = require("../models/LogEntry");
const GuildConfig = require("../models/GuildConfig");

const auditActionByEvent = {
  role_create: AuditLogEvent.RoleCreate,
  role_delete: AuditLogEvent.RoleDelete,
  role_update: AuditLogEvent.RoleUpdate,
  channel_create: AuditLogEvent.ChannelCreate,
  channel_delete: AuditLogEvent.ChannelDelete,
  channel_update: AuditLogEvent.ChannelUpdate,
  member_roles_update: AuditLogEvent.MemberRoleUpdate,
  member_nickname_update: AuditLogEvent.MemberUpdate
};

async function findExecutor(guild, event, targetId) {
  const action = auditActionByEvent[event];
  if (!action || !targetId || !guild.members.me?.permissions.has("ViewAuditLog")) return null;
  try {
    const logs = await guild.fetchAuditLogs({ type: action, limit: 8 });
    const now = Date.now();
    const entry = logs.entries.find(item =>
      item.target?.id === targetId && now - item.createdTimestamp <= 20_000 && now >= item.createdTimestamp
    );
    return entry?.executor?.id || null;
  } catch (error) {
    // Audit-log access is optional; preserve the event even without attribution.
    if (error.code !== 50013) console.warn("[Audit] No se pudo consultar el registro de Discord:", error.message);
    return null;
  }
}

async function recordAudit(client, guild, event, userId = null, details = "", targetId = null) {
  try {
    const actorId = userId || await findExecutor(guild, event, targetId);
    await LogEntry.create({ guildId: guild.id, event, userId: actorId, details: String(details).slice(0, 1800) });
    const config = await GuildConfig.findOne({ guildId: guild.id }).lean();
    if (!config?.logChannelId) return;
    const channel = await client.channels.fetch(config.logChannelId).catch(() => null);
    if (channel?.isTextBased() && channel.guildId === guild.id && channel.isSendable()) {
      const actor = actorId ? ` · Ejecutado por <@${actorId}>` : "";
      await channel.send({ content: `**${event}**${actor}\n${details || "Sin detalles"}` }).catch(() => null);
    }
  } catch (error) {
    console.error("[Audit] No se pudo registrar el evento:", error.message);
  }
}

module.exports = { recordAudit };
