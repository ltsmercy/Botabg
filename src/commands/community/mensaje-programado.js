const {SlashCommandBuilder,PermissionFlagsBits,MessageFlags}=require("discord.js");
const ScheduledMessage=require("../../models/ScheduledMessage");
const {panelEmbed,panelRows}=require("../../modules/scheduledMessages/engine");
const parseDate=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?null:d;};
module.exports={
 data:new SlashCommandBuilder().setName("mensaje-programado").setDescription("Programa publicaciones automáticas en un canal")
 .addSubcommand(s=>s.setName("crear").setDescription("Programa un mensaje").addChannelOption(o=>o.setName("canal").setDescription("Canal de publicación").setRequired(true)).addStringOption(o=>o.setName("mensaje").setDescription("Contenido a publicar").setRequired(true).setMaxLength(1900)).addStringOption(o=>o.setName("fecha").setDescription("Fecha ISO 8601 con zona horaria").setRequired(true)).addStringOption(o=>o.setName("repeticion").setDescription("Frecuencia").addChoices({name:"Una vez",value:"none"},{name:"Diaria",value:"daily"},{name:"Semanal",value:"weekly"})))
 .addSubcommand(s=>s.setName("listar").setDescription("Lista tus mensajes programados"))
 .addSubcommand(s=>s.setName("editar").setDescription("Edita un mensaje programado").addStringOption(o=>o.setName("id").setDescription("ID del mensaje").setRequired(true)).addStringOption(o=>o.setName("mensaje").setDescription("Nuevo contenido").setRequired(true).setMaxLength(1900)))
 .addSubcommand(s=>s.setName("cancelar").setDescription("Cancela una publicación").addStringOption(o=>o.setName("id").setDescription("ID del mensaje").setRequired(true)))
 .addSubcommand(s=>s.setName("panel").setDescription("Abre tu panel de publicaciones")),
 async execute(i){
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas el permiso Gestionar servidor.",flags:MessageFlags.Ephemeral});
  const sub=i.options.getSubcommand();
  if(sub==="crear"){
   const channel=i.options.getChannel("canal"),date=parseDate(i.options.getString("fecha"));
   if(!channel?.isTextBased()||!channel.permissionsFor(i.guild.members.me)?.has(["SendMessages"]))return i.reply({content:"No puedo publicar en ese canal. Revisa mis permisos.",flags:MessageFlags.Ephemeral});
   if(!date||date.getTime()<=Date.now()+30000)return i.reply({content:"La fecha debe ser válida y estar al menos 30 segundos en el futuro. Usa ISO 8601 con zona horaria.",flags:MessageFlags.Ephemeral});
   const m=await ScheduledMessage.create({guildId:i.guildId,channelId:channel.id,creatorId:i.user.id,content:i.options.getString("mensaje"),nextRunAt:date,recurrence:i.options.getString("repeticion")||"none"});
   return i.reply({content:`Publicación programada. ID: \`${m.id}\`\nCanal: ${channel}\nFecha: <t:${Math.floor(date.getTime()/1000)}:F>`,flags:MessageFlags.Ephemeral});
  }
  if(sub==="listar"||sub==="panel"){
   const items=await ScheduledMessage.find({guildId:i.guildId,status:{$in:["active","paused"]}}).sort({nextRunAt:1}).limit(5);
   if(!items.length)return i.reply({content:"No hay mensajes programados activos o pausados.",flags:MessageFlags.Ephemeral});
   return i.reply({content:items.map(m=>`• \`${m.id}\` · <#${m.channelId}> · ${m.status==="active"?"Activo":"Pausado"} · ${m.content.slice(0,70)}`).join("\n"),embeds:[panelEmbed(items[0])],components:panelRows(items[0]),flags:MessageFlags.Ephemeral});
  }
  const id=i.options.getString("id"),m=await ScheduledMessage.findOne({_id:id,guildId:i.guildId});
  if(!m)return i.reply({content:"No encontré esa publicación en este servidor.",flags:MessageFlags.Ephemeral});
  if(sub==="editar"){
   if(!["active","paused"].includes(m.status))return i.reply({content:"Solo puedes editar mensajes activos o pausados.",flags:MessageFlags.Ephemeral});
   m.content=i.options.getString("mensaje");await m.save();
   return i.reply({content:"Contenido actualizado correctamente.",flags:MessageFlags.Ephemeral});
  }
  if(m.status!=="active"&&m.status!=="paused")return i.reply({content:"Esa publicación ya está finalizada.",flags:MessageFlags.Ephemeral});
  m.status="cancelled";await m.save();return i.reply({content:"Publicación cancelada.",flags:MessageFlags.Ephemeral});
 }
};
