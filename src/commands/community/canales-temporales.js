const {SlashCommandBuilder,PermissionFlagsBits,ChannelType,MessageFlags}=require("discord.js");
const Config=require("../../models/TempVoiceConfig");
module.exports={data:new SlashCommandBuilder().setName("canales-temporales").setDescription("Configura salas de voz temporales").setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
 .addSubcommand(s=>s.setName("configurar").setDescription("Activa la creación automática de salas").addChannelOption(o=>o.setName("entrada").setDescription("Canal de voz que activa la creación").addChannelTypes(ChannelType.GuildVoice).setRequired(true)).addChannelOption(o=>o.setName("categoria").setDescription("Categoría donde crear las salas").addChannelTypes(ChannelType.GuildCategory)).addStringOption(o=>o.setName("nombre").setDescription("Usa {username} para el nombre del usuario").setMaxLength(100)).addIntegerOption(o=>o.setName("limite").setDescription("Límite inicial (0-99)").setMinValue(0).setMaxValue(99)))
 .addSubcommand(s=>s.setName("desactivar").setDescription("Desactiva la creación de salas"))
 .addSubcommand(s=>s.setName("estado").setDescription("Muestra la configuración actual")),
async execute(i){
 const sub=i.options.getSubcommand();
 if(sub==="configurar"){
  const entry=i.options.getChannel("entrada"),category=i.options.getChannel("categoria");
  const doc=await Config.findOneAndUpdate({guildId:i.guild.id},{$set:{triggerChannelId:entry.id,categoryId:category?.id||null,nameTemplate:i.options.getString("nombre")||"🔊・{username}",userLimit:i.options.getInteger("limite")??0,enabled:true}},{upsert:true,new:true,setDefaultsOnInsert:true});
  return i.reply({content:`✅ Salas temporales activadas. Entra a <#${doc.triggerChannelId}> para crear tu propia sala.`,flags:MessageFlags.Ephemeral});
 }
 if(sub==="desactivar"){await Config.updateOne({guildId:i.guild.id},{$set:{enabled:false}});return i.reply({content:"⏸️ Creación de salas temporales desactivada. Las salas ya creadas no se eliminarán automáticamente.",flags:MessageFlags.Ephemeral});}
 const cfg=await Config.findOne({guildId:i.guild.id}).lean();
 return i.reply({content:cfg?`Estado: ${cfg.enabled?"Activo":"Desactivado"}\nCanal de entrada: <#${cfg.triggerChannelId}>\nCategoría: ${cfg.categoryId?`<#${
 cfg.categoryId}>`:"Sin categoría"}\nNombre: ${cfg.nameTemplate}\nLímite: ${cfg.userLimit||"Sin límite"}`:"No hay salas temporales configuradas.",flags:MessageFlags.Ephemeral});
}};
