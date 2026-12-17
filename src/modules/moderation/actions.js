const Warning=require("../../models/Warning");
const ModCase=require("../../models/ModCase");
const ModCaseCounter=require("../../models/ModCaseCounter");
const GuildConfig=require("../../models/GuildConfig");
const {EmbedBuilder,MessageFlags}=require("discord.js");
const {canModerate}=require("./guards");

async function createCase(i,{targetId,action,reason,durationMinutes=null,active=true,metadata={}}){
 const counter=await ModCaseCounter.findOneAndUpdate(
  {guildId:i.guild.id},{$inc:{value:1}},{new:true,upsert:true,setDefaultsOnInsert:true}
 );
 const entry=await ModCase.create({guildId:i.guild.id,caseId:counter.value,userId:targetId,
  moderatorId:i.user.id,action,reason,durationMinutes,active,metadata});
 const cfg=await GuildConfig.findOne({guildId:i.guild.id}).lean();
 if(cfg?.modLogChannelId){
  const channel=await i.guild.channels.fetch(cfg.modLogChannelId).catch(()=>null);
  if(channel?.isTextBased()){
   const embed=new EmbedBuilder().setColor(0x5865F2).setTitle(`📋 Caso de moderación #${entry.caseId}`)
    .addFields({name:"Acción",value:action,inline:true},{name:"Usuario",value:`<@${targetId}>`,inline:true},
     {name:"Moderador",value:`<@${i.user.id}>`,inline:true},{name:"Motivo",value:reason||"Sin motivo"})
    .setTimestamp(entry.createdAt);
   if(durationMinutes)embed.addFields({name:"Duración",value:`${durationMinutes} minutos`,inline:true});
   await channel.send({embeds:[embed],allowedMentions:{parse:[]} }).catch(()=>{});
  }
 }
 return entry;
}
async function run(i,action,target,reason="Sin motivo especificado",duration=10){
 const denied=await canModerate(i,target,action);
 if(denied)return i.reply({content:denied,flags:MessageFlags.Ephemeral});
 try{
  if(action==="ban")await target.ban({reason});
  else if(action==="kick")await target.kick(reason);
  else if(action==="timeout")await target.timeout(duration*60000,reason);
  else if(action==="untimeout")await target.timeout(null,reason);
  else if(action==="warn")await Warning.create({guildId:i.guild.id,userId:target.id,moderatorId:i.user.id,reason});
  else return i.reply({content:"Acción no válida.",flags:MessageFlags.Ephemeral});
  const entry=await createCase(i,{targetId:target.id,action,reason,durationMinutes:action==="timeout"?duration:null,active:false});
  const labels={ban:"fue baneado",kick:"fue expulsado",timeout:`recibió timeout por ${duration} minutos`,untimeout:"ya no tiene timeout",warn:"recibió una advertencia"};
  return i.reply({content:`${action==="warn"?"⚠️":"🛡️"} ${target.user.tag} ${labels[action]}. Motivo: ${reason}\nCaso: **#${entry.caseId}**`});
 }catch(e){
  console.error("[Moderation]",e);
  return i.reply({content:"No se pudo completar la acción. Revisa los permisos y la jerarquía del bot.",flags:MessageFlags.Ephemeral});
 }
}
module.exports={run,createCase};
