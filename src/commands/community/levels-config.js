const {SlashCommandBuilder,PermissionFlagsBits,ChannelType,EmbedBuilder,MessageFlags}=require('discord.js');
const GuildConfig=require('../../models/GuildConfig');
module.exports={
 data:new SlashCommandBuilder().setName('levels-config').setDescription('Configura el sistema avanzado de niveles').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addBooleanOption(o=>o.setName('activo').setDescription('Activar o desactivar XP'))
 .addChannelOption(o=>o.setName('canal').setDescription('Canal para avisos de nivel').addChannelTypes(ChannelType.GuildText))
 .addBooleanOption(o=>o.setName('avisos').setDescription('Activar avisos al subir de nivel'))
 .addIntegerOption(o=>o.setName('recompensa-nivel').setDescription('Nivel que desbloquea un rol').setMinValue(1).setMaxValue(10000))
 .addRoleOption(o=>o.setName('rol-recompensa').setDescription('Rol que se entrega al alcanzar ese nivel'))
 .addIntegerOption(o=>o.setName('quitar-nivel').setDescription('Eliminar la recompensa configurada para este nivel').setMinValue(1).setMaxValue(10000))
 .addStringOption(o=>o.setName('mensaje').setDescription('Variables: {user}, {username}, {server}, {level}, {xp}, {messages}').setMaxLength(1000))
 .addBooleanOption(o=>o.setName('restaurar-mensaje').setDescription('Restaurar el mensaje predeterminado')),
 async execute(i){
  let cfg=await GuildConfig.findOne({guildId:i.guildId});if(!cfg)cfg=await GuildConfig.create({guildId:i.guildId});
  const enabled=i.options.getBoolean('activo'),channel=i.options.getChannel('canal'),announce=i.options.getBoolean('avisos'),rewardLevel=i.options.getInteger('recompensa-nivel'),rewardRole=i.options.getRole('rol-recompensa'),removeLevel=i.options.getInteger('quitar-nivel'),message=i.options.getString('mensaje'),reset=i.options.getBoolean('restaurar-mensaje');
  if(enabled!==null)cfg.levels.enabled=enabled;if(channel)cfg.levels.channelId=channel.id;if(announce!==null)cfg.levels.announce=announce;
  if(rewardLevel!==null||rewardRole){if(rewardLevel===null||!rewardRole)return i.reply({content:'Para crear una recompensa debes indicar **recompensa-nivel** y **rol-recompensa** juntos.',flags:MessageFlags.Ephemeral});
   const me=i.guild.members.me;if(rewardRole.id===i.guildId||rewardRole.managed||!me?.permissions.has(PermissionFlagsBits.ManageRoles)||rewardRole.position>=me.roles.highest.position)return i.reply({content:'No puedo entregar ese rol. Comprueba el permiso Gestionar roles y que el rol esté debajo del rol más alto de ABG.',flags:MessageFlags.Ephemeral});
   cfg.levels.rewards=cfg.levels.rewards.filter(r=>r.level!==rewardLevel);cfg.levels.rewards.push({level:rewardLevel,roleId:rewardRole.id});}
  if(removeLevel!==null)cfg.levels.rewards=cfg.levels.rewards.filter(r=>r.level!==removeLevel);if(message!==null)cfg.levels.message=message;if(reset)cfg.levels.message='🎉 {user} ha subido al **nivel {level}**.';
  await cfg.save();const rewards=cfg.levels.rewards.length?cfg.levels.rewards.sort((a,b)=>a.level-b.level).map(r=>`• Nivel **${r.level}** → <@&${r.roleId}>`).join('\n'):'Sin recompensas configuradas.';
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle('⚙️ Configuración avanzada de niveles').setDescription(`**Estado:** ${cfg.levels.enabled?'Activado':'Desactivado'}\n**Avisos:** ${cfg.levels.announce?'Activados':'Desactivados'}\n**Canal:** ${cfg.levels.channelId?`<#${cfg.levels.channelId}>`:'Canal del mensaje'}\n**XP por mensaje:** ${cfg.levels.xpMin}–${cfg.levels.xpMax}\n**Cooldown:** ${cfg.levels.cooldownSeconds} segundos\n\n**Mensaje de subida:**\n${cfg.levels.message}\n\n**Roles por nivel:**\n${rewards}`).setFooter({text:'ABG • Solo administradores'});
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
 }
};
