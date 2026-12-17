const {PermissionFlagsBits}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
async function canModerate(i,target=null,action=null){
 const {guild,member,user}=i;
 if(!guild||!member)return "Solo disponible en servidores.";
 const cfg=await GuildConfig.findOne({guildId:guild.id}).lean();
 const configuredAdmin=cfg?.adminRoleIds?.some(id=>member.roles.cache.has(id));
 const configuredMod=cfg?.moderatorRoleIds?.some(id=>member.roles.cache.has(id));
 const admin=member.permissions.has(PermissionFlagsBits.Administrator)||configuredAdmin;
 const permissionByAction={
  ban:PermissionFlagsBits.BanMembers,kick:PermissionFlagsBits.KickMembers,
  timeout:PermissionFlagsBits.ModerateMembers,untimeout:PermissionFlagsBits.ModerateMembers,
  warn:PermissionFlagsBits.ModerateMembers
 };
 const native=admin||(action?member.permissions.has(permissionByAction[action]||PermissionFlagsBits.ModerateMembers):
  [PermissionFlagsBits.ModerateMembers,PermissionFlagsBits.BanMembers,PermissionFlagsBits.KickMembers].some(p=>member.permissions.has(p)));
 if(!native&&!configuredMod)return "No tienes permisos o roles de moderación configurados para esta acción.";
 if(target){
  if(target.id===user.id)return "No puedes aplicar esta acción sobre ti mismo.";
  if(target.id===guild.ownerId)return "No puedes moderar al propietario.";
  if(user.id!==guild.ownerId&&!admin&&target.roles.highest.position>=member.roles.highest.position)return "No puedes moderar a alguien con un rol igual o superior al tuyo.";
  const bot=await guild.members.fetchMe();
  if(target.roles.highest.position>=bot.roles.highest.position)return "El rol del bot debe estar por encima del objetivo.";
  if(target.permissions.has(PermissionFlagsBits.Administrator))return "No puedes moderar a un administrador.";
 }
 return null;
}
module.exports={canModerate};
