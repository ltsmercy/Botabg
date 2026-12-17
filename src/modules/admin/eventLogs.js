const {Events,EmbedBuilder}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const COLORS={messageDelete:0xE74C3C,messageUpdate:0xF1C40F,memberJoin:0x2ECC71,memberLeave:0x95A5A6,banAdd:0xE74C3C,banRemove:0x2ECC71,channelCreate:0x2ECC71,channelDelete:0xE74C3C,roleCreate:0x2ECC71,roleDelete:0xE74C3C,roleUpdate:0xF1C40F,voiceUpdate:0x3498DB};
const TITLES={messageDelete:"🗑️ Mensaje eliminado",messageUpdate:"✏️ Mensaje editado",memberJoin:"📥 Miembro entró",memberLeave:"📤 Miembro salió",banAdd:"🔨 Usuario baneado",banRemove:"🔓 Ban removido",channelCreate:"📁 Canal creado",channelDelete:"🗂️ Canal eliminado",roleCreate:"🎭 Rol creado",roleDelete:"🎭 Rol eliminado",roleUpdate:"🎨 Rol actualizado",voiceUpdate:"🔊 Cambio de voz"};
const clip=(v,n=900)=>String(v||"").slice(0,n)||"—";
async function send(guild,key,fields,extra={}){
 try{
  const cfg=await GuildConfig.findOne({guildId:guild.id}).lean();
  if(!cfg?.eventLogs?.enabled||!cfg.eventLogs.channelId||!cfg.eventLogs.events.includes(key))return;
  const channel=await guild.channels.fetch(cfg.eventLogs.channelId).catch(()=>null);
  if(!channel?.isTextBased())return;
  const embed=new EmbedBuilder().setColor(COLORS[key]||0x5865F2).setTitle(TITLES[key]||"📋 Registro")
   .addFields(fields.slice(0,25)).setTimestamp();
  if(extra.description)embed.setDescription(clip(extra.description,1800));
  await channel.send({embeds:[embed],allowedMentions:{parse:[]}});
 }catch(e){console.error("[EventLogs]",key,e.message);}
}
function registerEventLogs(client){
 client.on(Events.MessageDelete,async m=>{
  if(!m.guild)return;
  let author=m.author;
  if(!author&&m.partial) m=await m.fetch().catch(()=>m);
  author=m.author;
  await send(m.guild,"messageDelete",[
   {name:"Autor",value:author?`${author.tag} (${author.id})`:"No disponible",inline:false},
   {name:"Canal",value:`<#${m.channelId}>`,inline:true},
   {name:"ID mensaje",value:m.id,inline:true},
   {name:"Contenido",value:clip(m.content,900),inline:false}
  ]);
 });
 client.on(Events.MessageUpdate,async(oldM,newM)=>{
  if(!newM.guild)return;
  if(newM.partial)newM=await newM.fetch().catch(()=>newM);
  if(oldM.partial)oldM=await oldM.fetch().catch(()=>oldM);
  if(oldM.content===newM.content)return;
  await send(newM.guild,"messageUpdate",[
   {name:"Autor",value:newM.author?`${newM.author.tag} (${newM.author.id})`:"No disponible"},
   {name:"Canal",value:`<#${newM.channelId}>`,inline:true},
   {name:"Antes",value:clip(oldM.content),inline:false},
   {name:"Después",value:clip(newM.content),inline:false}
  ],{description:`[Abrir mensaje](${newM.url})`});
 });
 client.on(Events.GuildMemberAdd,m=>send(m.guild,"memberJoin",[
  {name:"Usuario",value:`${m.user.tag} (${m.id})`},{name:"Miembros",value:String(m.guild.memberCount),inline:true}
 ]));
 client.on(Events.GuildMemberRemove,m=>send(m.guild,"memberLeave",[
  {name:"Usuario",value:`${m.user?.tag||"Desconocido"} (${m.id})`},{name:"Miembros",value:String(m.guild.memberCount),inline:true}
 ]));
 client.on(Events.GuildBanAdd,b=>send(b.guild,"banAdd",[
  {name:"Usuario",value:`${b.user.tag} (${b.user.id})`},{name:"Motivo",value:clip(b.reason||"No especificado")}
 ]));
 client.on(Events.GuildBanRemove,b=>send(b.guild,"banRemove",[
  {name:"Usuario",value:`${b.user.tag} (${b.user.id})`}
 ]));
 client.on(Events.ChannelCreate,c=>{if(c.guild)send(c.guild,"channelCreate",[{name:"Canal",value:`${c.name} (${c.id})`},{name:"Tipo",value:String(c.type)}]);});
 client.on(Events.ChannelDelete,c=>{if(c.guild)send(c.guild,"channelDelete",[{name:"Canal",value:`${c.name} (${c.id})`},{name:"Tipo",value:String(c.type)}]);});
 client.on(Events.GuildRoleCreate,r=>send(r.guild,"roleCreate",[{name:"Rol",value:`${r.name} (${r.id})`}]));
 client.on(Events.GuildRoleDelete,r=>send(r.guild,"roleDelete",[{name:"Rol",value:`${r.name} (${r.id})`}]));
 client.on(Events.GuildRoleUpdate,(oldR,newR)=>{
  if(oldR.name===newR.name&&oldR.color===newR.color&&oldR.permissions.bitfield===newR.permissions.bitfield)return;
  send(newR.guild,"roleUpdate",[
   {name:"Rol",value:`${newR.name} (${newR.id})`},
   {name:"Nombre anterior",value:oldR.name,inline:true},
   {name:"Nombre nuevo",value:newR.name,inline:true},
   {name:"Color",value:`${oldR.hexColor} → ${newR.hexColor}`,inline:true}
  ]);
 });
 client.on(Events.VoiceStateUpdate,(oldS,newS)=>{
  if(!newS.guild)return;
  if(oldS.channelId===newS.channelId&&oldS.serverMute===newS.serverMute&&oldS.serverDeaf===newS.serverDeaf)return;
  const member=newS.member||oldS.member;
  send(newS.guild,"voiceUpdate",[
   {name:"Usuario",value:member?`${member.user.tag} (${member.id})`:"Desconocido"},
   {name:"Antes",value:oldS.channelId?`<#${oldS.channelId}>`:"Sin canal",inline:true},
   {name:"Ahora",value:newS.channelId?`<#${newS.channelId}>`:"Sin canal",inline:true},
   {name:"Mute servidor",value:`${oldS.serverMute} → ${newS.serverMute}`,inline:true},
   {name:"Deaf servidor",value:`${oldS.serverDeaf} → ${newS.serverDeaf}`,inline:true}
  ]);
 });
}
module.exports={registerEventLogs};
