const {SlashCommandBuilder,PermissionFlagsBits,ChannelType,EmbedBuilder,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const EVENTS=[
 ["messageDelete","Mensajes eliminados"],["messageUpdate","Mensajes editados"],
 ["memberJoin","Entradas de miembros"],["memberLeave","Salidas de miembros"],
 ["banAdd","Baneos"],["banRemove","Desbaneos"],["channelCreate","Canales creados"],
 ["channelDelete","Canales eliminados"],["roleCreate","Roles creados"],
 ["roleDelete","Roles eliminados"],["roleUpdate","Roles modificados"],["voiceUpdate","Cambios de voz"]
];
const names=Object.fromEntries(EVENTS);
module.exports={
 data:new SlashCommandBuilder().setName("logs").setDescription("Configura los registros de eventos del servidor")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("configurar").setDescription("Selecciona el canal de registros")
  .addChannelOption(o=>o.setName("canal").setDescription("Canal de texto").setRequired(true).addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
 .addSubcommand(s=>s.setName("activar").setDescription("Activa el registro de un evento")
  .addStringOption(o=>o.setName("evento").setDescription("Evento a registrar").setRequired(true).addChoices(...EVENTS.map(([value,name])=>({name,value})))))
 .addSubcommand(s=>s.setName("desactivar").setDescription("Desactiva el registro de un evento")
  .addStringOption(o=>o.setName("evento").setDescription("Evento a dejar de registrar").setRequired(true).addChoices(...EVENTS.map(([value,name])=>({name,value})))))
 .addSubcommand(s=>s.setName("todo").setDescription("Activa todos los eventos disponibles"))
 .addSubcommand(s=>s.setName("estado").setDescription("Muestra la configuración actual")),
 async execute(i){
  const sub=i.options.getSubcommand();
  if(sub==="configurar"){
   const ch=i.options.getChannel("canal");
   await GuildConfig.findOneAndUpdate({guildId:i.guildId},{$set:{"eventLogs.enabled":true,"eventLogs.channelId":ch.id}},{upsert:true,setDefaultsOnInsert:true});
   return i.reply({content:`✅ Registros activados en ${ch}. Usa \`/logs activar\` para elegir los eventos.`,flags:MessageFlags.Ephemeral});
  }
  const cfg=await GuildConfig.findOne({guildId:i.guildId})||await GuildConfig.create({guildId:i.guildId});
  if(sub==="activar"||sub==="desactivar"){
   const event=i.options.getString("evento");
   const set=new Set(cfg.eventLogs.events||[]);
   if(sub==="activar")set.add(event);else set.delete(event);
   cfg.eventLogs.events=[...set];await cfg.save();
   return i.reply({content:`✅ Registro de **${names[event]}** ${sub==="activar"?"activado":"desactivado"}.`,flags:MessageFlags.Ephemeral});
  }
  if(sub==="todo"){cfg.eventLogs.events=EVENTS.map(x=>x[0]);await cfg.save();return i.reply({content:"✅ Todos los eventos están activados.",flags:MessageFlags.Ephemeral});}
  const active=new Set(cfg.eventLogs.events||[]);
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("📋 Configuración de logs")
   .setDescription(`**Estado:** ${cfg.eventLogs.enabled?"🟢 Activo":"⚪ Inactivo"}\n**Canal:** ${cfg.eventLogs.channelId?`<#${cfg.eventLogs.channelId}>`:"No configurado"}\n\n${EVENTS.map(([id,label])=>`${active.has(id)?"🟢":"⚪"} ${label}`).join("\n")}`);
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
 }
};
