const {SlashCommandBuilder,PermissionFlagsBits,MessageFlags}=require("discord.js");
const Reminder=require("../../models/Reminder");
const {reminderEmbed,actionRow}=require("../../modules/reminders/engine");
const parseDate=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?null:d;};
module.exports={
 data:new SlashCommandBuilder().setName("recordatorio").setDescription("Crea y administra recordatorios")
 .addSubcommand(s=>s.setName("crear").setDescription("Programa un recordatorio").addStringOption(o=>o.setName("mensaje").setDescription("Qué necesitas recordar").setRequired(true).setMaxLength(1500)).addStringOption(o=>o.setName("fecha").setDescription("Fecha ISO 8601, ejemplo 2026-12-20T18:30:00-03:00").setRequired(true)).addStringOption(o=>o.setName("repeticion").setDescription("Frecuencia del recordatorio").addChoices({name:"Una vez",value:"none"},{name:"Diaria",value:"daily"},{name:"Semanal",value:"weekly"})).addChannelOption(o=>o.setName("canal").setDescription("Canal para enviar; si se omite, se envía por mensaje privado")))
 .addSubcommand(s=>s.setName("listar").setDescription("Muestra tus recordatorios activos"))
 .addSubcommand(s=>s.setName("cancelar").setDescription("Cancela uno de tus recordatorios").addStringOption(o=>o.setName("id").setDescription("ID del recordatorio").setRequired(true)))
 .addSubcommand(s=>s.setName("panel").setDescription("Abre tu panel de recordatorios")),
 async execute(i){
  const sub=i.options.getSubcommand();
  if(sub==="crear"){
   const date=parseDate(i.options.getString("fecha"));
   if(!date||date.getTime()<=Date.now()+30000)return i.reply({content:"La fecha debe ser válida y estar al menos 30 segundos en el futuro. Usa formato ISO 8601 con zona horaria.",flags:MessageFlags.Ephemeral});
   const channel=i.options.getChannel("canal");
   if(channel&&(!channel.isTextBased()||!channel.permissionsFor(i.guild.members.me)?.has(["SendMessages","EmbedLinks"])))return i.reply({content:"No tengo permisos para enviar mensajes en ese canal.",flags:MessageFlags.Ephemeral});
   const r=await Reminder.create({guildId:i.guildId||null,creatorId:i.user.id,channelId:channel?.id||null,content:i.options.getString("mensaje"),dueAt:date,recurrence:i.options.getString("repeticion")||"none"});
   return i.reply({content:`Recordatorio creado. ID: \`${r.id}\`\nFecha: <t:${Math.floor(date.getTime()/1000)}:F>\nEntrega: ${channel?channel:"mensaje privado"}.`,flags:MessageFlags.Ephemeral});
  }
  if(sub==="listar"||sub==="panel"){
   const items=await Reminder.find({creatorId:i.user.id,status:"active"}).sort({dueAt:1}).limit(10);
   if(!items.length)return i.reply({content:"No tienes recordatorios activos.",flags:MessageFlags.Ephemeral});
   const embeds=items.map(r=>reminderEmbed(r));
   const components=items.slice(0,5).map(r=>actionRow(r));
   return i.reply({content:`Tus recordatorios activos (máximo 10 mostrados):\n${items.map(r=>`• \`${r.id}\` — <t:${Math.floor(new Date(r.dueAt).getTime()/1000)}:f> — ${r.content.slice(0,80)}`).join("\n")}`,embeds:embeds.slice(0,1),components:components.slice(0,5),flags:MessageFlags.Ephemeral});
  }
  const id=i.options.getString("id"),r=await Reminder.findById(id);
  if(!r||r.creatorId!==i.user.id)return i.reply({content:"No encontré un recordatorio tuyo con ese ID.",flags:MessageFlags.Ephemeral});
  if(r.status!=="active")return i.reply({content:"Ese recordatorio ya está finalizado.",flags:MessageFlags.Ephemeral});
  r.status="cancelled";await r.save();return i.reply({content:"Recordatorio cancelado.",flags:MessageFlags.Ephemeral});
 }
};
