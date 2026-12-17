const {SlashCommandBuilder,PermissionFlagsBits,ChannelType,EmbedBuilder,MessageFlags}=require("discord.js");
const Birthday=require("../../models/Birthday");
const GuildConfig=require("../../models/GuildConfig");

const data=new SlashCommandBuilder().setName("cumpleanos").setDescription("Registra y administra cumpleaños del servidor")
 .addSubcommand(s=>s.setName("registrar").setDescription("Registra tu cumpleaños (sin año de nacimiento)")
  .addIntegerOption(o=>o.setName("dia").setDescription("Día del mes").setMinValue(1).setMaxValue(31).setRequired(true))
  .addIntegerOption(o=>o.setName("mes").setDescription("Mes (1 a 12)").setMinValue(1).setMaxValue(12).setRequired(true))
  .addBooleanOption(o=>o.setName("anuncio_publico").setDescription("Permitir que el bot te felicite en el canal (por defecto: no)")))
 .addSubcommand(s=>s.setName("consultar").setDescription("Consulta un cumpleaños registrado")
  .addUserOption(o=>o.setName("usuario").setDescription("Miembro (por defecto, tú)")))
 .addSubcommand(s=>s.setName("eliminar").setDescription("Elimina tu cumpleaños registrado"))
 .addSubcommand(s=>s.setName("configurar").setDescription("Configura los avisos y recompensas")
  .addBooleanOption(o=>o.setName("activo").setDescription("Activar el sistema"))
  .addChannelOption(o=>o.setName("canal").setDescription("Canal de anuncios").addChannelTypes(ChannelType.GuildText))
  .addIntegerOption(o=>o.setName("recompensa").setDescription("Monedas entregadas (0 para desactivar)").setMinValue(0).setMaxValue(1000000))
  .addStringOption(o=>o.setName("zona_horaria").setDescription("Zona IANA, ej. America/Santiago")))
 .addSubcommand(s=>s.setName("panel").setDescription("Muestra la configuración de cumpleaños"));

module.exports={data,async execute(i){
 const sub=i.options.getSubcommand();
 if((sub==="configurar"||sub==="panel")&&!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)){
  return i.reply({content:"❌ Necesitas el permiso Administrar servidor para gestionar la configuración de cumpleaños.",flags:MessageFlags.Ephemeral});
 }
 if(sub==="registrar"){
  const day=i.options.getInteger("dia"),month=i.options.getInteger("mes");
  const valid=new Date(Date.UTC(2000,month-1,day));
  if(valid.getUTCMonth()!==month-1||valid.getUTCDate()!==day)return i.reply({content:"❌ Esa fecha no existe.",flags:MessageFlags.Ephemeral});
  const publicAnnouncement=i.options.getBoolean("anuncio_publico")??false;
  await Birthday.findOneAndUpdate({guildId:i.guildId,userId:i.user.id},{$set:{month,day,publicAnnouncement},$setOnInsert:{guildId:i.guildId,userId:i.user.id,lastAnnouncedYear:null,lastRewardYear:null}},{upsert:true,new:true});
  return i.reply({content:`✅ Cumpleaños registrado: **${String(day).padStart(2,"0")}/${String(month).padStart(2,"0")}**. Año de nacimiento no solicitado. Anuncio público: **${publicAnnouncement?"sí":"no"}**.`,flags:MessageFlags.Ephemeral});
 }
 if(sub==="consultar"){
  const user=i.options.getUser("usuario")||i.user;
  const b=await Birthday.findOne({guildId:i.guildId,userId:user.id});
  if(!b)return i.reply({content:"No hay un cumpleaños registrado para ese miembro.",flags:MessageFlags.Ephemeral});
  return i.reply({content:`🎂 Cumpleaños de ${user}: **${String(b.day).padStart(2,"0")}/${String(b.month).padStart(2,"0")}**.`,flags:MessageFlags.Ephemeral});
 }
 if(sub==="eliminar"){
  const r=await Birthday.deleteOne({guildId:i.guildId,userId:i.user.id});
  return i.reply({content:r.deletedCount?"🗑️ Tu cumpleaños fue eliminado.":"No tenías un cumpleaños registrado.",flags:MessageFlags.Ephemeral});
 }
 let cfg=await GuildConfig.findOne({guildId:i.guildId});
 if(!cfg)cfg=await GuildConfig.create({guildId:i.guildId});
 if(sub==="configurar"){
  const active=i.options.getBoolean("activo"),channel=i.options.getChannel("canal"),reward=i.options.getInteger("recompensa"),tz=i.options.getString("zona_horaria");
  if(active!==null)cfg.birthdays.enabled=active;
  if(channel)cfg.birthdays.channelId=channel.id;
  if(reward!==null)cfg.birthdays.rewardCoins=reward;
  if(tz){
   try{new Intl.DateTimeFormat("en-US",{timeZone:tz});cfg.birthdays.timeZone=tz;}
   catch{return i.reply({content:"❌ Zona horaria IANA no válida.",flags:MessageFlags.Ephemeral});}
  }
  await cfg.save();
 }
 const e=new EmbedBuilder().setColor(0xF1C40F).setTitle("🎂 Sistema de cumpleaños")
  .setDescription(`**Estado:** ${cfg.birthdays.enabled?"Activado":"Desactivado"}\n**Canal:** ${cfg.birthdays.channelId?`<#${cfg.birthdays.channelId}>`:"No configurado"}\n**Recompensa:** ${cfg.birthdays.rewardCoins} monedas\n**Zona horaria:** ${cfg.birthdays.timeZone}\n\nLos miembros registran su fecha con \`/cumpleanos registrar\`. El anuncio público es opcional y está desactivado por defecto.`);
 return i.reply({embeds:[e],flags:MessageFlags.Ephemeral});
}};
