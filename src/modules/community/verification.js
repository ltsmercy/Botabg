const {PermissionFlagsBits,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
async function handleComponent(i){
 if(!i.inGuild())return i.reply({content:"Esta verificación solo funciona dentro de un servidor.",flags:MessageFlags.Ephemeral});
 const cfg=await GuildConfig.findOne({guildId:i.guildId});const v=cfg?.verification;
 if(!v?.enabled||!v.roleId)return i.reply({content:"El sistema de verificación no está configurado actualmente.",flags:MessageFlags.Ephemeral});
 const role=await i.guild.roles.fetch(v.roleId).catch(()=>null);if(!role)return i.reply({content:"El rol de verificación ya no existe. Contacta con un administrador.",flags:MessageFlags.Ephemeral});
 const member=await i.guild.members.fetch(i.user.id);if(member.roles.cache.has(role.id))return i.reply({content:"✅ Ya estás verificado.",flags:MessageFlags.Ephemeral});
 const bot=await i.guild.members.fetchMe();if(!bot.permissions.has(PermissionFlagsBits.ManageRoles)||role.managed||role.position>=bot.roles.highest.position)return i.reply({content:"No puedo asignar el rol. Informa a un administrador para revisar mis permisos y la jerarquía de roles.",flags:MessageFlags.Ephemeral});
 await member.roles.add(role,"Verificación mediante panel ABG");return i.reply({content:`✅ Verificación completada. Recibiste el rol **${role.name}**.`,flags:MessageFlags.Ephemeral});
}
module.exports={handleComponent};
