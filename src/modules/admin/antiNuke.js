const {AuditLogEvent,EmbedBuilder,Events}=require('discord.js');
const GuildConfig=require('../../models/GuildConfig');
const ACTIONS=new Map([
 [AuditLogEvent.ChannelDelete,'Eliminación de canal'],[AuditLogEvent.RoleDelete,'Eliminación de rol'],
 [AuditLogEvent.MemberBanAdd,'Baneo de miembro'],[AuditLogEvent.MemberKick,'Expulsión de miembro'],
 [AuditLogEvent.BotAdd,'Añadir bot'],[AuditLogEvent.WebhookCreate,'Crear webhook'],
 [AuditLogEvent.WebhookDelete,'Eliminar webhook']
]);
function registerAntiNuke(client){
 const activity=new Map();
 client.on(Events.GuildAuditLogEntryCreate,async(entry,guild)=>{
  try{
   const label=ACTIONS.get(entry.action);if(!label||!entry.executorId)return;
   const cfg=await GuildConfig.findOne({guildId:guild.id});const an=cfg?.antiNuke;
   if(!an?.enabled||(an.trustedUserIds||[]).includes(entry.executorId))return;
   if(entry.executorId===guild.ownerId||entry.executor?.bot)return;
   const key=`${guild.id}:${entry.executorId}`;const now=Date.now(),windowMs=(an.windowSeconds||10)*1000;
   const list=(activity.get(key)||[]).filter(x=>now-x.time<=windowMs);list.push({time:now,action:label});activity.set(key,list);
   if(list.length<(an.threshold||3))return;
   activity.set(key,[]);
   let channel=null;try{channel=an.logChannelId?await guild.channels.fetch(an.logChannelId):null;}catch{}
   if(!channel?.isTextBased())channel=guild.systemChannel;
   if(!channel?.isTextBased())channel=guild.channels.cache.find(c=>c.isTextBased()&&c.permissionsFor(guild.members.me)?.has('SendMessages'));
   if(!channel)return;
   const counts=[...new Set(list.map(x=>x.action))].map(a=>`${a}: ${list.filter(x=>x.action===a).length}`).join('\n');
   const embed=new EmbedBuilder().setColor(0xED4245).setTitle('🚨 Anti-Nuke: actividad sospechosa')
    .setDescription(`Se detectaron **${list.length} acciones administrativas** en ${an.windowSeconds||10} segundos.`)
    .addFields({name:'Ejecutor',value:`<@${entry.executorId}> (\`${entry.executorId}\`)`},{name:'Acciones detectadas',value:counts.slice(0,1024)})
    .setFooter({text:'ABG Anti-Nuke · Revisa los permisos y el registro de auditoría'}).setTimestamp();
   await channel.send({embeds:[embed]});
  }catch(error){console.error('[AntiNuke] Error:',error);}
 });
}
module.exports={registerAntiNuke};
