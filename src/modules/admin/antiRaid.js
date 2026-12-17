const {Events,EmbedBuilder,PermissionFlagsBits}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const arrivals=new Map(),lastAlert=new Map();
const now=()=>Date.now();
async function report(guild,cfg,members,actionResult=""){
 const channelId=cfg.antiRaid?.logChannelId||cfg.modLogChannelId;
 const channel=channelId?await guild.channels.fetch(channelId).catch(()=>null):guild.systemChannel;
 if(!channel?.isTextBased())return;
 const embed=new EmbedBuilder().setColor(0xED4245).setTitle("🚨 Protección Anti-Raid activada")
  .setDescription(`Se detectaron **${members.length} nuevas entradas** en ${cfg.antiRaid.windowSeconds} segundos.`)
  .addFields({name:"Acción",value:cfg.antiRaid.action==="timeout"?"Timeout preventivo aplicado a cuentas no confiables":"Alerta enviada; no se restringieron usuarios",inline:false},
   {name:"Usuarios detectados",value:members.slice(0,10).map(m=>`${m.user.tag} · ${m.id}`).join("\n").slice(0,1000)||"—"})
  .setFooter({text:"ABG Anti-Raid • Revisa la actividad antes de tomar medidas"}).setTimestamp();
 await channel.send({embeds:[embed],allowedMentions:{parse:[]}}).catch(()=>{});
}
function registerAntiRaid(client){
 client.on(Events.GuildMemberAdd,async member=>{
  try{
   const cfg=await GuildConfig.findOne({guildId:member.guild.id}).lean();const ar=cfg?.antiRaid;
   if(!ar?.enabled||ar.trustedUserIds?.includes(member.id))return;
   const t=now(),key=member.guild.id,windowMs=(ar.windowSeconds||20)*1000;
   const recent=(arrivals.get(key)||[]).filter(x=>t-x.time<=windowMs);recent.push({time:t,id:member.id});arrivals.set(key,recent);
   if(recent.length<(ar.threshold||6)||t-(lastAlert.get(key)||0)<windowMs)return;
   lastAlert.set(key,t);
   const ids=new Set(recent.map(x=>x.id));
   const members=[];
   for(const id of ids){const m=id===member.id?member:await member.guild.members.fetch(id).catch(()=>null);if(m)members.push(m);}
   if(ar.action==="timeout"){
    const me=member.guild.members.me;
    if(me?.permissions.has(PermissionFlagsBits.ModerateMembers)){
     for(const m of members){if(ar.trustedUserIds?.includes(m.id)||m.id===member.guild.ownerId||!m.moderatable)continue;await m.timeout(10*60*1000,"Protección Anti-Raid: entrada masiva detectada").catch(()=>{});}
    }
   }
   await report(member.guild,{...cfg,antiRaid:ar},members);
  }catch(e){console.error("[AntiRaid]",e.message);}
 });
}
module.exports={registerAntiRaid};
