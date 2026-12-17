const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder,
  ButtonStyle, ChannelSelectMenuBuilder, ChannelType, PermissionFlagsBits, MessageFlags
}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const Suggestion=require("../../models/Suggestion");

async function getConfig(guildId){
  return await GuildConfig.findOne({guildId}) || await GuildConfig.create({guildId});
}
function makePanel(cfg){
  const s=cfg.suggestions||{};
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("💡 ABG · Panel de sugerencias")
    .setDescription(`**Estado:** ${s.enabled?"🟢 Activado":"🔴 Desactivado"}\n**Canal público:** ${s.channelId?`<#${s.channelId}>`:"No configurado"}\n**Canal de revisión:** ${s.reviewChannelId?`<#${s.reviewChannelId}>`:"No configurado"}\n\nLos miembros envían propuestas con \`/sugerir\`. El equipo puede revisar y cambiar su estado con \`/sugerencias\`.`)
    .setFooter({text:"ABG · Configuración guardada por servidor"});
  const controls=[
    new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId("sugpanel:toggle").setLabel(s.enabled?"Desactivar":"Activar").setEmoji(s.enabled?"🔴":"🟢").setStyle(s.enabled?ButtonStyle.Danger:ButtonStyle.Success),
      new ButtonBuilder().setCustomId("sugpanel:refresh").setLabel("Actualizar").setEmoji("🔄").setStyle(ButtonStyle.Secondary),
      new ButtonBuilder().setCustomId("sugpanel:recent").setLabel("Ver recientes").setEmoji("📋").setStyle(ButtonStyle.Primary)
    ),
    new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("sugpanel:public").setPlaceholder("Elegir canal público").addChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)
    ),
    new ActionRowBuilder().addComponents(
      new ChannelSelectMenuBuilder().setCustomId("sugpanel:review").setPlaceholder("Elegir canal privado de revisión").addChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)
    )
  ];
  return {embeds:[embed],components:controls};
}
async function show(i){
  if(!i.guild)return i.reply({content:"Este panel solo funciona dentro de un servidor.",flags:MessageFlags.Ephemeral});
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
  return i.reply({...makePanel(await getConfig(i.guild.id)),flags:MessageFlags.Ephemeral});
}
async function handle(i,action){
  if(!i.guild)return i.reply({content:"Este panel solo funciona dentro de un servidor.",flags:MessageFlags.Ephemeral});
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
  const cfg=await getConfig(i.guild.id);
  if(action==="toggle"){
    cfg.suggestions.enabled=!cfg.suggestions.enabled;
    await cfg.save();
    return i.update(makePanel(cfg));
  }
  if(action==="public"||action==="review"){
    const key=action==="public"?"channelId":"reviewChannelId";
    cfg.set(`suggestions.${key}`,i.values[0]);
    if(action==="public")cfg.suggestions.enabled=true;
    await cfg.save();
    return i.update(makePanel(cfg));
  }
  if(action==="refresh")return i.update(makePanel(cfg));
  if(action==="recent"){
    const rows=await Suggestion.find({guildId:i.guildId}).sort({createdAt:-1}).limit(8).lean();
    const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("📋 Sugerencias recientes")
      .setDescription(rows.length?rows.map(x=>`**#${String(x._id).slice(-6)}** · ${({pending:"Pendiente",approved:"Aprobada",rejected:"Rechazada",implemented:"Implementada"})[x.status]||x.status}\n${String(x.content||"").slice(0,160)}\n👍 ${x.upvotes?.length||0} · 👎 ${x.downvotes?.length||0}`).join("\n\n"):"Todavía no hay sugerencias registradas.")
      .setFooter({text:"Para revisar una propuesta usa /sugerencias estado"});
    return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
  }
}
module.exports={show,handle};
