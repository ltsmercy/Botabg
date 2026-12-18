const { recordAudit } = require("../services/audit");

function registerLogEvents(client) {
  client.on("guildMemberAdd", member =>
    recordAudit(client, member.guild, "member_join", member.id, `${member.user.tag} se unió al servidor.`));
  client.on("guildMemberRemove", member =>
    recordAudit(client, member.guild, "member_leave", member.id, `${member.user?.tag || member.id} salió del servidor.`));

  client.on("guildMemberUpdate", (oldMember, newMember) => {
    const oldRoles = new Set(oldMember.roles.cache.keys());
    const newRoles = new Set(newMember.roles.cache.keys());
    const added = [...newRoles].filter(id => !oldRoles.has(id));
    const removed = [...oldRoles].filter(id => !newRoles.has(id));
    if (added.length || removed.length) {
      const parts = [];
      if (added.length) parts.push(`roles añadidos: ${added.map(id => `<@&${id}>`).join(", ")}`);
      if (removed.length) parts.push(`roles retirados: ${removed.map(id => `<@&${id}>`).join(", ")}`);
      recordAudit(client, newMember.guild, "member_roles_update", null,
        `Roles de ${newMember.user.tag} (${newMember.id}) — ${parts.join("; ")}.`, newMember.id);
    }
    if (oldMember.nickname !== newMember.nickname) {
      recordAudit(client, newMember.guild, "member_nickname_update", null,
        `Apodo de ${newMember.user.tag} (${newMember.id}): ${oldMember.nickname || "sin apodo"} → ${newMember.nickname || "sin apodo"}.`, newMember.id);
    }
  });

  client.on("roleCreate", role =>
    recordAudit(client, role.guild, "role_create", null, `Se creó el rol ${role.name} (${role.id}).`, role.id));
  client.on("roleDelete", role =>
    recordAudit(client, role.guild, "role_delete", null, `Se eliminó el rol ${role.name} (${role.id}).`, role.id));
  client.on("roleUpdate", (oldRole, newRole) => {
    const changes = [];
    if (oldRole.name !== newRole.name) changes.push(`nombre: ${oldRole.name} → ${newRole.name}`);
    if (oldRole.hexColor !== newRole.hexColor) changes.push(`color: ${oldRole.hexColor} → ${newRole.hexColor}`);
    if (oldRole.permissions.bitfield !== newRole.permissions.bitfield) changes.push("permisos modificados");
    if (oldRole.hoist !== newRole.hoist) changes.push(`mostrar separado: ${newRole.hoist}`);
    if (oldRole.mentionable !== newRole.mentionable) changes.push(`mencionable: ${newRole.mentionable}`);
    if (changes.length) recordAudit(client, newRole.guild, "role_update", null,
      `Rol ${newRole.id}: ${changes.join("; ")}.`, newRole.id);
  });

  client.on("channelCreate", channel => {
    if (channel.guild) recordAudit(client, channel.guild, "channel_create", null,
      `Se creó el canal ${channel.name} (${channel.id}).`, channel.id);
  });
  client.on("channelDelete", channel => {
    if (channel.guild) recordAudit(client, channel.guild, "channel_delete", null,
      `Se eliminó el canal ${channel.name} (${channel.id}).`, channel.id);
  });
  client.on("channelUpdate", (oldChannel, newChannel) => {
    if (!newChannel.guild) return;
    const changes = [];
    if (oldChannel.name !== newChannel.name) changes.push(`nombre: ${oldChannel.name} → ${newChannel.name}`);
    if ("topic" in oldChannel && oldChannel.topic !== newChannel.topic) changes.push("tema/descripción modificada");
    if ("nsfw" in oldChannel && oldChannel.nsfw !== newChannel.nsfw) changes.push(`NSFW: ${newChannel.nsfw}`);
    if ("rateLimitPerUser" in oldChannel && oldChannel.rateLimitPerUser !== newChannel.rateLimitPerUser) changes.push(`modo lento: ${newChannel.rateLimitPerUser}s`);
    if (changes.length) recordAudit(client, newChannel.guild, "channel_update", null,
      `Canal ${newChannel.id}: ${changes.join("; ")}.`, newChannel.id);
  });
}

module.exports = { registerLogEvents };
