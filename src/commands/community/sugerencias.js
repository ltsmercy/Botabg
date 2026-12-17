const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
const Suggestion=require("../../models/Suggestion");
const GuildConfig=require("../../models/GuildConfig");
const engine=require("../../modules/community/suggestions");
const states=[{name:"Pendiente",value:"pending"},{name:"Aprobada",value:"approved"},{name:"Rechazada",value:"rejected"},{name:"Implementada",value:"implemented"}];
module.exports={
 data:new SlashCommandBuilder().setName("sugerencias").setDescription("Configura y administra las sugerencias")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("configurar").setDescription("Configura los canales del sistema")
  .addChannelOption(o=>o.setName("canal").setDescription("Canal donde se publican sugerencias").setRequired(true))
  .addChannelOption(o=>o.setName("revision").setDescription("Canal privado para avisos de nuevas sugerencias")))
 .addSubcommand(s=>s.setName("listar").setDescription("Muestra sugerencias recientes")
  .addStringOption(o=>o.setName("estado").setDescription("Filtrar por estado").addChoices(...states)))
 .addSubcommand(s=>s.setName("estado").setDescription("Revisa una sugerencia")
  .addStringOption(o=>o.setName("id").setDescription("ID corto mostrado en la sugerencia").setRequired(true))
  .addStringOption(o=>o.setName("nuevo_estado").setDescription("Estado nuevo").setRequired(true).addChoices(...states.filter(x=>x.value!=="pending")))
  .addStringOption(o=>o.setName("motivo").setDescription("Respuesta visible para el autor").setMaxLength(800))),
 async execute(i,client){
  const sub=i.options.getSubcommand();
  if(sub==="configurar"){
   const channel=i.options.getChannel("canal"),review=i.options.getChannel("revision");
   if(!channel.isTextBased()||(review&&!review.isTextBased()))return i.reply({content:"Selecciona canales de texto.",flags:MessageFlags.Ephemeral});
   await GuildConfig.findOneAndUpdate({guildId:i.guildId},{$set:{suggestions:{enabled:true,channelId:channel.id,reviewChannelId:review?.id||null}}},{upsert:true,new:true,setDefaultsOnInsert:true});
   return i.reply({content:`✅ Sugerencias activadas en ${channel}.${review?` Avisos de revisión: ${review}.`:""}`,flags:MessageFlags.Ephemeral});
  }
  if(sub==="listar"){
   const filter={guildId:i.guildId};const status=i.options.getString("estado");if(status)filter.status=status;
   const rows=await Suggestion.find(filter).sort({createdAt:-1}).limit(10).lean();
   if(!rows.length)return i.reply({content:"No hay sugerencias para mostrar.",flags:MessageFlags.Ephemeral});
   const e=new EmbedBuilder().setColor(0x5865F2).setTitle("💡 Sugerencias recientes").setDescription(rows.map(x=>`**#${String(x._id).slice(-6)}** · ${engine.LABELS[x.status]}\n${x.content.slice(0,180)}${x.content.length>180?"…":""}\n👍 ${x.upvotes.length} · 👎 ${x.downvotes.length} · <@${x.authorId}>`).join("\n\n")).setFooter({text:"Usa /sugerencias estado para revisar una sugerencia"});
   return i.reply({embeds:[e],flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
  }
  const short=i.options.getString("id").trim();
  if(!/^[a-f0-9]{6,24}$/i.test(short))return i.reply({content:"ID inválido. Usa entre los últimos 6 y 24 caracteres del ID mostrado en la sugerencia.",flags:MessageFlags.Ephemeral});
  const matches=await Suggestion.aggregate([
   {$match:{guildId:i.guildId}},
   {$addFields:{_idText:{$toString:"$_id"}}},
   {$match:{_idText:{$regex:short+"$",$options:"i"}}},
   {$limit:2}
  ]);
  if(matches.length>1)return i.reply({content:"Ese ID corto no es único. Usa los últimos 8 caracteres del ID completo.",flags:MessageFlags.Ephemeral});
  const doc=matches.length?await Suggestion.findById(matches[0]._id):null;
  if(!doc)return i.reply({content:"No encontré esa sugerencia.",flags:MessageFlags.Ephemeral});
  const status=i.options.getString("nuevo_estado"),reason=i.options.getString("motivo");
  doc.status=status;doc.reviewedBy=i.user.id;doc.reviewReason=reason||null;await doc.save();
  await engine.refreshMessage(doc,client);
  const cfg=await GuildConfig.findOne({guildId:i.guildId}).lean();
  if(cfg?.suggestions?.reviewChannelId){
   const ch=await i.guild.channels.fetch(cfg.suggestions.reviewChannelId).catch(()=>null);
   if(ch?.isTextBased())await ch.send({embeds:[new EmbedBuilder().setColor(0x5865F2).setTitle("📋 Sugerencia revisada").setDescription(`Sugerencia **#${short}** · ${engine.LABELS[status]}\nAutor: <@${doc.authorId}>\nRevisada por: <@${i.user.id}>${reason?`\nMotivo: ${reason}`:""}`)],allowedMentions:{parse:[]}});
  }
  const author=await client.users.fetch(doc.authorId).catch(()=>null);
  if(author)await author.send({embeds:[new EmbedBuilder().setColor(0x5865F2).setTitle("📬 Actualización de tu sugerencia").setDescription(`En **${i.guild.name}**, tu sugerencia **#${short}** ahora está: **${engine.LABELS[status]}**.${reason?`\n\nRespuesta: ${reason}`:""}`)]}).catch(()=>{});
  return i.reply({content:`✅ Sugerencia #${short} actualizada: **${engine.LABELS[status]}**.`,flags:MessageFlags.Ephemeral});
 }
};
