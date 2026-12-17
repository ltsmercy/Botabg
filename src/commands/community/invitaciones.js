const {SlashCommandBuilder,EmbedBuilder,PermissionFlagsBits,ChannelType,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const {Referral,Invite}=require("../../models/InviteTracking");
const {fetchSnapshot}=require("../../modules/community/invitesEngine");
const fmt=n=>Number(n||0).toLocaleString("es-CL");
const data=new SlashCommandBuilder().setName("invitaciones").setDescription("Seguimiento de invitaciones y referidos")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("configurar").setDescription("Configura el seguimiento y las recompensas")
  .addBooleanOption(o=>o.setName("activo").setDescription("Activar o desactivar seguimiento"))
  .addChannelOption(o=>o.setName("canal").setDescription("Canal para avisos").addChannelTypes(ChannelType.GuildText))
  .addIntegerOption(o=>o.setName("recompensa").setDescription("Monedas por nuevo referido (0 desactiva)").setMinValue(0).setMaxValue(1000000)))
 .addSubcommand(s=>s.setName("panel").setDescription("Muestra el panel interactivo del sistema"))
 .addSubcommand(s=>s.setName("ranking").setDescription("Top 10 miembros por invitaciones"))
 .addSubcommand(s=>s.setName("usuario").setDescription("Consulta las invitaciones de un miembro")
  .addUserOption(o=>o.setName("miembro").setDescription("Miembro a consultar")))
 .addSubcommand(s=>s.setName("sincronizar").setDescription("Actualiza la línea base de invitaciones"));
async function panel(i,update=false){
 const cfg=await GuildConfig.findOne({guildId:i.guildId});
 const total=await Referral.countDocuments({guildId:i.guildId});
 const inviters=await Referral.distinct("inviterId",{guildId:i.guildId});
 const tracked=await Invite.countDocuments({guildId:i.guildId});
 const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🔗 Centro de invitaciones")
  .setDescription(`**Estado:** ${cfg?.invites?.enabled?"🟢 Activado":"🔴 Desactivado"}\n**Canal:** ${cfg?.invites?.channelId?`<#${cfg.invites.channelId}>`:"No configurado"}\n**Recompensa:** ${fmt(cfg?.invites?.rewardCoins)} monedas\n\n**Referidos registrados:** ${fmt(total)}\n**Invitadores:** ${fmt(inviters.length)}\n**Códigos detectados:** ${fmt(tracked)}`)
  .setFooter({text:"La atribución comienza después de que ABG obtiene una línea base de invitaciones."});
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("invite:refresh").setLabel("Actualizar panel").setEmoji("🔄").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("invite:ranking").setLabel("Ver ranking").setEmoji("🏆").setStyle(ButtonStyle.Secondary));
 return update?i.update({embeds:[embed],components:[row]}):i.reply({embeds:[embed],components:[row],flags:MessageFlags.Ephemeral});
}
async function ranking(i,update=false){
 const rows=await Referral.aggregate([{$match:{guildId:i.guildId}},{$group:{_id:"$inviterId",total:{$sum:1}}},{$sort:{total:-1}},{$limit:10}]);
 const desc=rows.length?rows.map((x,n)=>`**${n+1}.** <@${x._id}> · **${fmt(x.total)}** invitaciones`).join("\n"):"Todavía no hay invitaciones registradas.";
 const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🏆 Ranking de invitaciones").setDescription(desc).setFooter({text:"Referidos registrados por ABG"});
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("invite:panel").setLabel("Volver al panel").setEmoji("↩️").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("invite:ranking").setLabel("Actualizar").setEmoji("🔄").setStyle(ButtonStyle.Primary));
 return update?i.update({embeds:[embed],components:[row]}):i.reply({embeds:[embed],components:[row],flags:MessageFlags.Ephemeral});
}
async function executeComponent(i,view){if(view==="panel")return panel(i,true);if(view==="ranking")return ranking(i,true);}
module.exports={data,executeComponent,async execute(i){
 const sub=i.options.getSubcommand();
 let cfg=await GuildConfig.findOne({guildId:i.guildId});
 if(!cfg)cfg=await GuildConfig.create({guildId:i.guildId});
 if(sub==="configurar"){
  const active=i.options.getBoolean("activo"),channel=i.options.getChannel("canal"),reward=i.options.getInteger("recompensa");
  if(active!==null)cfg.invites.enabled=active;
  if(channel)cfg.invites.channelId=channel.id;
  if(reward!==null)cfg.invites.rewardCoins=reward;
  await cfg.save();
  return i.reply({content:"✅ Configuración guardada. ABG necesita **Gestionar servidor** para consultar los usos de invitaciones.",flags:MessageFlags.Ephemeral});
 }
 if(sub==="sincronizar"){
  await i.deferReply({flags:MessageFlags.Ephemeral});
  const snapshot=await fetchSnapshot(i.guild);
  return i.editReply(snapshot?`✅ Línea base actualizada: **${snapshot.size}** invitaciones detectadas. Los próximos ingresos podrán atribuirse si se detecta un único código incrementado.`:"❌ No pude leer las invitaciones. Comprueba que ABG tenga el permiso **Gestionar servidor**.");
 }
 if(sub==="panel")return panel(i);
 if(sub==="ranking")return ranking(i);
 if(sub==="usuario"){
  const user=i.options.getUser("miembro")||i.user;
  const total=await Referral.countDocuments({guildId:i.guildId,inviterId:user.id});
  const recent=await Referral.find({guildId:i.guildId,inviterId:user.id}).sort({joinedAt:-1}).limit(5).lean();
  const embed=new EmbedBuilder().setColor(0x57F287).setTitle(`🔗 Invitaciones de ${user.username}`)
   .setDescription(`**Referidos registrados:** ${fmt(total)}\n\n**Últimos miembros:**\n${recent.length?recent.map(x=>`• <@${x.inviteeId}> · <t:${Math.floor(new Date(x.joinedAt).getTime()/1000)}:R>`).join("\n"):"Sin referidos todavía."}`);
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
 }
}}
