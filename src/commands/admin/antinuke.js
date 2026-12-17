const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,ChannelType,MessageFlags}=require('discord.js');
const GuildConfig=require('../../models/GuildConfig');
const data=new SlashCommandBuilder().setName('antinuke').setDescription('Protección contra acciones administrativas destructivas')
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName('estado').setDescription('Muestra la configuración Anti-Nuke'))
 .addSubcommand(s=>s.setName('activar').setDescription('Activa las alertas Anti-Nuke')
  .addIntegerOption(o=>o.setName('umbral').setDescription('Acciones para generar alerta (2-20)').setMinValue(2).setMaxValue(20).setRequired(true))
  .addIntegerOption(o=>o.setName('ventana').setDescription('Ventana en segundos (5-120)').setMinValue(5).setMaxValue(120).setRequired(true))
  .addChannelOption(o=>o.setName('canal').setDescription('Canal para alertas').addChannelTypes(ChannelType.GuildText)))
 .addSubcommand(s=>s.setName('desactivar').setDescription('Desactiva Anti-Nuke'))
 .addSubcommand(s=>s.setName('confiar').setDescription('Excluye a un usuario de las alertas').addUserOption(o=>o.setName('usuario').setDescription('Usuario').setRequired(true)))
 .addSubcommand(s=>s.setName('quitar-confianza').setDescription('Quita un usuario de la lista de confianza').addUserOption(o=>o.setName('usuario').setDescription('Usuario').setRequired(true)));
async function get(id){let c=await GuildConfig.findOne({guildId:id});if(!c)c=await GuildConfig.create({guildId:id});return c;}
module.exports={data,async execute(i){if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:'Necesitas Administrar servidor para configurar Anti-Nuke.',flags:MessageFlags.Ephemeral});
 const cfg=await get(i.guildId);cfg.antiNuke=cfg.antiNuke||{};const a=cfg.antiNuke,sub=i.options.getSubcommand();
 if(sub==='activar'){a.enabled=true;a.threshold=i.options.getInteger('umbral');a.windowSeconds=i.options.getInteger('ventana');const ch=i.options.getChannel('canal');if(ch)a.logChannelId=ch.id;await cfg.save();return i.reply({embeds:[new EmbedBuilder().setColor(0x57F287).setTitle('🛡️ Anti-Nuke activado').setDescription(`Se enviará una alerta al detectar **${a.threshold} acciones** en **${a.windowSeconds} segundos**.\nCanal: ${a.logChannelId?`<#${a.logChannelId}>`:'canal de registros del servidor o canal disponible'}.\n\nAnti-Nuke alerta; no expulsa ni sanciona automáticamente.`)],flags:MessageFlags.Ephemeral});}
 if(sub==='desactivar'){a.enabled=false;await cfg.save();return i.reply({content:'🔕 Anti-Nuke desactivado.',flags:MessageFlags.Ephemeral});}
 if(sub==='confiar'||sub==='quitar-confianza'){const u=i.options.getUser('usuario'),ids=a.trustedUserIds||[];a.trustedUserIds=sub==='confiar'?[...new Set([...ids,u.id])]:ids.filter(x=>x!==u.id);await cfg.save();return i.reply({content:sub==='confiar'?`✅ ${u.tag} añadido a la lista de confianza.`:`✅ ${u.tag} quitado de la lista de confianza.`,flags:MessageFlags.Ephemeral});}
 return i.reply({embeds:[new EmbedBuilder().setColor(a.enabled?0x57F287:0x747F8D).setTitle('🛡️ Estado de Anti-Nuke').addFields({name:'Estado',value:a.enabled?'🟢 Activado':'🔴 Desactivado',inline:true},{name:'Umbral',value:String(a.threshold||3),inline:true},{name:'Ventana',value:`${a.windowSeconds||10}s`,inline:true},{name:'Canal',value:a.logChannelId?`<#${a.logChannelId}>`:'Automático',inline:true},{name:'Usuarios de confianza',value:String((a.trustedUserIds||[]).length),inline:true}).setFooter({text:'Detecta eliminaciones y acciones administrativas repetidas.'})],flags:MessageFlags.Ephemeral});
}};
