const GuildConfig = require("../models/GuildConfig");

function hasNativeAdmin(permissions) {
  if (!permissions) return false;
  try {
    const bits = BigInt(permissions.bitfield ?? permissions ?? "0");
    return (bits & 0x20n) === 0x20n || (bits & 0x8n) === 0x8n;
  } catch { return false; }
}

async function getGuildAccess(client, guildId, userId, nativePermissions = null) {
  const botGuild = await client.guilds.fetch(guildId).catch(() => null);
  if (!botGuild) return { botGuild: null, config: null, isAdmin: false, isModerator: false };

  const config = await GuildConfig.findOne({ guildId }).lean();
  const member = await botGuild.members.fetch(userId).catch(() => null);
  const memberRoleIds = new Set(member ? [...member.roles.cache.keys()] : []);
  const nativeAdmin = hasNativeAdmin(nativePermissions);
  const configuredAdmin = (config?.adminRoleIds || []).some(id => memberRoleIds.has(id));
  const configuredModerator = (config?.moderatorRoleIds || []).some(id => memberRoleIds.has(id));
  const isAdmin = nativeAdmin || configuredAdmin;

  return {
    botGuild,
    config,
    isAdmin,
    isModerator: isAdmin || configuredModerator
  };
}

module.exports = { getGuildAccess, hasNativeAdmin };
