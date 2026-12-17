const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,ChannelType,MessageFlags}=require("discord.js");
const AutoResponse=require("../../models/AutoResponse");
const NAME=/^[a-z0-9_-]{2,32}$/;
module.exports={data:new SlashCommandBuilder().setName("respuestas-auto").setDescription("Administra respuestas automáticas por palabras clave").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("crear").setDescription("Crea una regla").addStringOption(o=>o.setName("nombre").setDescription("Identificador único").setRequired(true).setMaxLength(32)).addStringOption(o=>o.setName("disparador").setDescription("Palabra o frase que activa la respuesta").setRequired(true).setMaxLength(100)).addStringOption(o=>o.setName("respuesta").setDescription("Texto; antepone embed: para enviarlo como embed").setRequired(true).setMaxLength(1800)).addStringOption(o=>o.setName("coincidencia").setDescription("Tipo de coincidencia").addChoices({name:"Contiene",value:"contains"},{name:"Exacta",value:"exact"},{name:"Comienza con",value:"starts"})).addIntegerOption(o=>o.setName("enfriamiento").setDescription("Segundos por usuario (0-3600)").setMinValue(0).setMaxValue(3600)).addChannelOption(o=>o.setName("canal").setDescription("Limitar a un canal").addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
 .addSubcommand(s=>s.setName("eliminar").setDescription("Elimina una regla").addStringOption(o=>o.setName("nombre").setDescription("Identificador").setRequired(true)))
 .addSubcommand(s=>s.setName("activar").setDescription("Activa una regla").addStringOption(o=>o.setName("nombre").setDescription("Identificador").setRequired(true)))
 .addSubcommand(s=>s.setName("desactivar").setDescription("Desactiva una regla").addStringOption(o=>o.setName("nombre").setDescription("Identificador").setRequired(true)))
 .addSubcommand(s=>s.setName("listar").setDescription("Lista reglas configuradas")),
 async execute(i){
  const sub=i.options.getSubcommand(),name=(i.options.getString("nombre")||"").toLowerCase().trim();
  if(sub==="crear"){
   if(!NAME.test(name))return i.reply({content:"Nombre inválido: usa 2–32 caracteres a-z, 0-9, guion o guion bajo.",flags:MessageFlags.Ephemeral});
   const trigger=i.options.getString("disparador").trim(),response=i.options.getString("respuesta");
   if(!trigger)return i.reply({content:"El disparador no puede estar vacío.",flags:MessageFlags.Ephemeral});
   const channel=i.options.getChannel("canal");
   try{
    await AutoResponse.create({guildId:i.guildId,name,trigger,response,matchType:i.options.getString("coincidencia")||"contains",cooldownSeconds:i.options.getInteger("enfriamiento")??10,channelIds:channel?[channel.id]:[],createdBy:i.user.id});
    return i.reply({content:`✅ Regla **${name}** creada. Se activa cuando un mensaje coincide con **${trigger}**.`,flags:MessageFlags.Ephemeral});
   }catch(e){if(e.code===11000)return i.reply({content:"Ya existe una regla con ese nombre.",flags:MessageFlags.Ephemeral});throw e;}
  }
  if(sub==="eliminar"){
   const r=await AutoResponse.deleteOne({guildId:i.guildId,name});
   return i.reply({content:r.deletedCount?`🗑️ Regla **${name}** eliminada.`:"No encontré esa regla.",flags:MessageFlags.Ephemeral});
  }
  if(sub==="activar"||sub==="desactivar"){
   const r=await AutoResponse.updateOne({guildId:i.guildId,name},{$set:{enabled:sub==="activar"}});
   return i.reply({content:r.matchedCount?`✅ Regla **${name}** ${sub==="activar"?"activada":"desactivada"}.`:"No encontré esa regla.",flags:MessageFlags.Ephemeral});
  }
  const rows=await AutoResponse.find({guildId:i.guildId}).sort({name:1}).limit(25).lean();
  if(!rows.length)return i.reply({content:"No hay respuestas automáticas configuradas.",flags:MessageFlags.Ephemeral});
  const e=new EmbedBuilder().setColor(0x5865F2).setTitle("⚡ Respuestas automáticas")
   .setDescription(rows.map(r=>`**${r.name}** · ${r.enabled?"🟢 Activa":"⚪ Inactiva"}\nDisparador: \`${r.trigger}\` · ${r.matchType}\n${r.channelIds.length?`Canal: <#${r.channelIds[0]}>`:"Todos los canales"} · Enfriamiento: ${r.cooldownSeconds}s`).join("\n\n"))
   .setFooter({text:"Máximo 25 reglas mostradas"});
  return i.reply({embeds:[e],flags:MessageFlags.Ephemeral});
 }
};
