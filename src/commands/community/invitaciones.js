const {
 SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, ChannelType,
 ActionRowBuilder, ButtonBuilder, ButtonStyle, ChannelSelectMenuBuilder,
 MessageFlags
}=require('discord.js');
const GuildConfig=require('../../models/GuildConfig');
const {Referral,Invite}=require('../../models/InviteTracking');
const {fetchSnapshot}=require('../../modules/community/invitesEngine');
const fmt=n=>Number(n||0).toLocaleString('es-CL');
const data=new SlashCommandBuilder().setName('invitaciones').setDescription('Seguimiento de invitaciones y referidos')
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName('configurar').setDescription('Configura el seguimiento y las recompensas')
  .addBooleanOption(o=>o.setName('activo').setDescription('Activar o desactivar seguimiento'))
  .addChannelOption(o=>o.setName('canal').setDescription('Canal para avisos').addChannelTypes(ChannelType.GuildText))
  .addIntegerOption(o=>o.setName('recompensa').setDescription('Monedas por nuevo referido (0 desactiva)').setMinValue(0).setMaxValue(1000000)))
 .addSubcommand(s=>s.setName('panel').setDescription('Muestra el panel interactivo del sistema'))
 .addSubcommand(s=>s.setName('ranking').setDescription('Top 10 miembros por invitaciones'))
 .addSubcommand(s=>s.setName('usuario').setDescription('Consulta las invitaciones de un miembro').addUserOption(o=>o.setName('miembro').setDescription('Miembro a consultar')))
 .addSubcommand(s=>s.setName('sincronizar').setDescription('Actualiza la línea base de invitaciones'));
async function getConfig(guildId){let cfg=await GuildConfig.findOne({guildId});if(!cfg)cfg=await GuildConfig.create({guildId});return cfg;}
function rows(cfg){
 const buttons=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('invite:toggle').setLabel(cfg.invites?.enabled?'Desactivar':'Activar').setEmoji(cfg.invites?.enabled?'⏸️':'▶️').setStyle(cfg.invites?.enabled?ButtonStyle.Danger:ButtonStyle.Success),
  new ButtonBuilder().setCustomId('invite:sync').setLabel('Sincronizar').setEmoji('🔄').setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId('invite:ranking').setLabel('Ranking').setEmoji('🏆').setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId('invite:refresh').setLabel('Actualizar').setEmoji('♻️').setStyle(ButtonStyle.Secondary)
 );
 const channel=new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId('invite:channel').setPlaceholder('Selecciona el canal de avisos…').setChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1));
 return [buttons,channel];
}
async function panel(i,update=false){
 const cfg=await getConfig(i.guildId);
 const [total,inviters,tracked]=await Promise.all([Referral.countDocuments({guildId:i.guildId}),Referral.distinct('inviterId',{guildId:i.guildId}),Invite.countDocuments({guildId:i.guildId})]);
 const embed=new EmbedBuilder().setColor(cfg.invites?.enabled?0x57F287:0x747F8D).setTitle('🔗 ABG · Centro de invitaciones')
  .setDescription(`**Seguimiento:** ${cfg.invites?.enabled?'🟢 Activado':'🔴 Desactivado'}\n**Canal de avisos:** ${cfg.invites?.channelId?`<#${cfg.invites.channelId}>`:'No configurado'}\n**Recompensa por referido:** ${fmt(cfg.invites?.rewardCoins)} monedas\n\n**Referidos registrados:** ${fmt(total)}\n**Invitadores únicos:** ${fmt(inviters.length)}\n**Códigos registrados:** ${fmt(tracked)}`)
  .addFields({name:'⚙️ Acciones',value:'Activa o pausa el seguimiento, sincroniza los códigos y revisa el ranking. El canal seleccionado recibirá los nuevos ingresos atribuidos.'})
  .setFooter({text:'La atribución requiere permiso Gestionar servidor para ABG.'});
 const components=rows(cfg);
 return update?(i.deferred||i.replied?i.editReply({embeds:[embed],components}):i.update({embeds:[embed],components})):i.reply({embeds:[embed],components,flags:MessageFlags.Ephemeral});
}
async function ranking(i,update=false){
 const rows=await Referral.aggregate([{$match:{guildId:i.guildId}},{$group:{_id:'$inviterId',total:{$sum:1}}},{$sort:{total:-1}},{$limit:10}]);
 const desc=rows.length?rows.map((x,n)=>`**${n+1}.** <@${x._id}> · **${fmt(x.total)}** invitaciones`).join('\n'):'Todavía no hay invitaciones registradas.';
 const embed=new EmbedBuilder().setColor(0xF1C40F).setTitle('🏆 Ranking de invitaciones').setDescription(desc).setFooter({text:'Referidos registrados por ABG'});
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('invite:panel').setLabel('Volver al panel').setEmoji('↩️').setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId('invite:ranking').setLabel('Actualizar').setEmoji('🔄').setStyle(ButtonStyle.Primary));
 return update?(i.deferred||i.replied?i.editReply({embeds:[embed],components:[row]}):i.update({embeds:[embed],components:[row]})):i.reply({embeds:[embed],components:[row],flags:MessageFlags.Ephemeral});
}
async function executeComponent(i,action){
 if(!i.guild)return;
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:'Necesitas el permiso **Gestionar servidor** para administrar este panel.',flags:MessageFlags.Ephemeral});
 if(action==='panel'||action==='refresh')return panel(i,true);
 if(action==='ranking')return ranking(i,true);
 if(action==='toggle'){
  const cfg=await getConfig(i.guildId);cfg.invites.enabled=!cfg.invites.enabled;await cfg.save();
  return panel(i,true);
 }
 if(action==='sync'){
  await i.deferUpdate();const snapshot=await fetchSnapshot(i.guild);
  if(!snapshot)return i.followUp({content:'❌ No pude consultar las invitaciones. Comprueba que ABG tenga el permiso **Gestionar servidor**.',flags:MessageFlags.Ephemeral});
  await panel(i,true).catch(async()=>i.followUp({content:`✅ Línea base sincronizada: ${snapshot.size} códigos detectados.`,flags:MessageFlags.Ephemeral}));
  return;
 }
 if(action==='channel'&&i.isChannelSelectMenu()){
  const cfg=await getConfig(i.guildId);cfg.invites.channelId=i.values[0];await cfg.save();return panel(i,true);
 }
}
module.exports={data,executeComponent,async execute(i){
 const sub=i.options.getSubcommand();let cfg=await getConfig(i.guildId);
 if(sub==='configurar'){
  const active=i.options.getBoolean('activo'),channel=i.options.getChannel('canal'),reward=i.options.getInteger('recompensa');
  if(active!==null)cfg.invites.enabled=active;if(channel)cfg.invites.channelId=channel.id;if(reward!==null)cfg.invites.rewardCoins=reward;await cfg.save();
  return i.reply({content:'✅ Configuración guardada. ABG necesita **Gestionar servidor** para consultar los usos de invitaciones.',flags:MessageFlags.Ephemeral});
 }
 if(sub==='sincronizar'){
  await i.deferReply({flags:MessageFlags.Ephemeral});const snapshot=await fetchSnapshot(i.guild);
  return i.editReply(snapshot?`✅ Línea base actualizada: **${snapshot.size}** invitaciones detectadas.`:'❌ No pude leer las invitaciones. Comprueba que ABG tenga el permiso **Gestionar servidor**.');
 }
 if(sub==='panel')return panel(i);if(sub==='ranking')return ranking(i);
 if(sub==='usuario'){
  const user=i.options.getUser('miembro')||i.user;const total=await Referral.countDocuments({guildId:i.guildId,inviterId:user.id});
  const recent=await Referral.find({guildId:i.guildId,inviterId:user.id}).sort({joinedAt:-1}).limit(5).lean();
  const embed=new EmbedBuilder().setColor(0x57F287).setTitle(`🔗 Invitaciones de ${user.username}`).setDescription(`**Referidos registrados:** ${fmt(total)}\n\n**Últimos miembros:**\n${recent.length?recent.map(x=>`• <@${x.inviteeId}> · <t:${Math.floor(new Date(x.joinedAt).getTime()/1000)}:R>`).join('\n'):'Sin referidos todavía.'}`);
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
 }
}};
