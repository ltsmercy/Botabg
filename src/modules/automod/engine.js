const GuildConfig=require("../../models/GuildConfig");
const {PermissionFlagsBits,EmbedBuilder}=require("discord.js");
const buckets=new Map();
function isCapsFlood(content,a){
 const letters=content.replace(/[^a-záéíóúüñ]/gi,"");
 if(letters.length<(a.capsMinLength||12))return false;
 const upper=(letters.match(/[A-ZÁÉÍÓÚÜÑ]/g)||[]).length;
 return upper/letters.length>=(a.capsRatio||0.7);
}
function registerAutoMod(client){
 client.on("messageCreate",async m=>{
  if(!m.guild||m.author.bot||!m.content)return;
  try{
   const cfg=await GuildConfig.findOne({guildId:m.guild.id});
   if(!cfg?.automod?.enabled)return;
   const a=cfg.automod;
   if((a.ignoredChannelIds||[]).includes(m.channel.id))return;
   if(m.member?.roles?.cache?.some(r=>(a.ignoredRoleIds||[]).includes(r.id)))return;
   if(m.member?.permissions?.has(PermissionFlagsBits.ManageMessages)||m.member?.permissions?.has(PermissionFlagsBits.Administrator))return;
   let reason=null;
   const content=m.content;
   if(a.antiInvites&&/(discord\.gg\/|discord(?:app)?\.com\/invite\/)/i.test(content))reason="Invitación de Discord";
   else if(a.antiLinks&&/(https?:\/\/|www\.)/i.test(content))reason="Enlace";
   else if((a.badWords||[]).some(w=>w&&content.toLowerCase().includes(w.toLowerCase())))reason="Palabra bloqueada";
   else if(m.mentions.users.size>(a.maxMentions??5))reason="Menciones masivas";
   else if(a.antiCaps&&isCapsFlood(content,a))reason="Exceso de mayúsculas";
   if(!reason&&a.antiSpam){
    const key=`${m.guild.id}:${m.author.id}`,now=Date.now(),windowMs=Math.max(1000,(a.spamWindowSeconds||7)*1000);
    const history=(buckets.get(key)||[]).filter(x=>now-x.at<windowMs);
    const normalized=content.trim().toLowerCase();
    const duplicate=history.filter(x=>x.content===normalized).length>=1;
    history.push({at:now,content:normalized});buckets.set(key,history);
    if(history.length>=(a.spamMessages||5)||duplicate)reason=duplicate?"Mensaje repetido":"Spam";
    if(buckets.size>5000){for(const [k,v] of buckets){if(!v.length||now-v[v.length-1].at>windowMs*3)buckets.delete(k);if(buckets.size<=4000)break;}}
   }
   if(!reason)return;
   const me=await m.guild.members.fetchMe().catch(()=>null);
   if(!me?.permissions.has(PermissionFlagsBits.ManageMessages))return;
   const deleted=await m.delete().then(()=>true).catch(()=>false);
   if(!deleted)return;
   const notice=await m.channel.send({content:`🛡️ ${m.author}, tu mensaje fue eliminado por AutoMod (**${reason}**).`}).catch(()=>null);
   if(notice)setTimeout(()=>notice.delete().catch(()=>{}),6000);
   if(cfg.modLogChannelId){
    const log=await m.guild.channels.fetch(cfg.modLogChannelId).catch(()=>null);
    if(log?.isTextBased()){
     const embed=new EmbedBuilder().setColor(0xED4245).setTitle("🛡️ AutoMod · Acción")
      .addFields({name:"Usuario",value:`${m.author.tag} (${m.author.id})`},{name:"Motivo",value:reason},{name:"Canal",value:`<#${m.channel.id}>`},{name:"Mensaje eliminado",value:"Sí"})
      .setTimestamp();
     await log.send({embeds:[embed]}).catch(()=>{});
    }
   }
  }catch(e){console.error("[AutoMod] Error procesando mensaje:",e);}
 });
}
module.exports={registerAutoMod,isCapsFlood};
