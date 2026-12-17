const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const data=new SlashCommandBuilder().setName("verificacion").setDescription("Configura el panel de verificación de miembros")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("publicar").setDescription("Publica el botón de verificación en este canal")
  .addRoleOption(o=>o.setName("rol").setDescription("Rol que recibirán los miembros verificados").setRequired(true))
  .addStringOption(o=>o.setName("mensaje").setDescription("Texto que aparecerá en el panel").setMaxLength(900)))
 .addSubcommand(s=>s.setName("desactivar").setDescription("Desactiva el panel de verificación"))
 .addSubcommand(s=>s.setName("estado").setDescription("Consulta la configuración actual"));
module.exports={data,async execute(i){
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor para configurar la verificación.",flags:MessageFlags.Ephemeral});
 let cfg=await GuildConfig.findOne({guildId:i.guildId});if(!cfg)cfg=await GuildConfig.create({guildId:i.guildId});
 const sub=i.options.getSubcommand();
 if(sub==="desactivar"){cfg.verification.enabled=false;await cfg.save();return i.reply({content:"🔕 Panel de verificación desactivado.",flags:MessageFlags.Ephemeral});}
 if(sub==="estado"){const v=cfg.verification||{};return i.reply({content:`Estado: **${v.enabled?"Activado":"Desactivado"}**\nRol: ${v.roleId?`<@&${v.roleId}>`:"No configurado"}\nCanal: ${v.channelId?`<#${v.channelId}>`:"No configurado"}`,flags:MessageFlags.Ephemeral});}
 const role=i.options.getRole("rol"),botMember=await i.guild.members.fetchMe();
 if(!botMember.permissions.has(PermissionFlagsBits.ManageRoles))return i.reply({content:"Necesito el permiso Gestionar roles.",flags:MessageFlags.Ephemeral});
 if(role.managed||role.position>=botMember.roles.highest.position)return i.reply({content:"No puedo asignar ese rol. Coloca mi rol por encima del rol de verificación y elige un rol asignable.",flags:MessageFlags.Ephemeral});
 const description=i.options.getString("mensaje")||"Pulsa el botón **Verificarme** para confirmar que eres miembro de este servidor y recibir acceso.";
 const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🛡️ Verificación de miembro").setDescription(description).setFooter({text:`${i.guild.name} • Sistema de verificación`}).setTimestamp();
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("verify:claim").setLabel("Verificarme").setEmoji("✅").setStyle(ButtonStyle.Success));
 const msg=await i.channel.send({embeds:[embed],components:[row]});cfg.verification={enabled:true,roleId:role.id,channelId:i.channelId,messageId:msg.id};await cfg.save();
 return i.reply({content:`✅ Panel publicado en ${i.channel} y configurado para entregar ${role}.`,flags:MessageFlags.Ephemeral});
}};
