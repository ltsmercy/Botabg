const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder,
  ButtonStyle, ChannelSelectMenuBuilder, ChannelType, ModalBuilder,
  TextInputBuilder, TextInputStyle, PermissionFlagsBits, MessageFlags
}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");

async function getConfig(guildId){
  return await GuildConfig.findOne({guildId}) || await GuildConfig.create({guildId});
}
function buildPanel(c){
  const l=c.levels;
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("⭐ ABG · Panel de niveles y experiencia")
    .setDescription(`**Sistema XP:** ${l.enabled?"🟢 Activado":"🔴 Desactivado"}\n**Avisos de nivel:** ${l.announce?"🟢 Activados":"🔴 Desactivados"}\n**Canal de avisos:** ${l.channelId?`<#${l.channelId}>`:"Canal donde se escribe"}\n**XP por mensaje:** ${l.xpMin}–${l.xpMax}\n**Tiempo entre XP:** ${l.cooldownSeconds} segundos\n**Recompensas:** ${l.rewards.length} nivel(es) configurado(s)\n\nUsa los controles para ajustar el sistema. Las recompensas por nivel se administran con \`/levels-config\`.`)
    .setFooter({text:"ABG · Niveles por servidor"});
  const row1=new ActionRowBuilder().addComponents(
    new ButtonBuilder().setCustomId("levels:toggle").setLabel(l.enabled?"Desactivar XP":"Activar XP").setEmoji("⭐").setStyle(l.enabled?ButtonStyle.Danger:ButtonStyle.Success),
    new ButtonBuilder().setCustomId("levels:announce").setLabel(l.announce?"Desactivar avisos":"Activar avisos").setEmoji("📣").setStyle(ButtonStyle.Primary),
    new ButtonBuilder().setCustomId("levels:message").setLabel("Editar mensaje").setEmoji("✏️").setStyle(ButtonStyle.Secondary)
  );
  const row2=new ActionRowBuilder().addComponents(
    new ChannelSelectMenuBuilder().setCustomId("levels:channel").setPlaceholder("Seleccionar canal de avisos").addChannelTypes(ChannelType.GuildText).setMinValues(1).setMaxValues(1)
  );
  return {embeds:[embed],components:[row1,row2],flags:MessageFlags.Ephemeral};
}
async function show(i){
  if(!i.guild)return i.reply({content:"Este panel solo funciona dentro de un servidor.",flags:MessageFlags.Ephemeral});
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
  return i.reply(buildPanel(await getConfig(i.guild.id)));
}
async function handleComponent(i,action){
  if(!i.guild)return;
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
  const c=await getConfig(i.guild.id);
  if(action==="toggle"||action==="announce"){
    const key=action==="toggle"?"levels.enabled":"levels.announce";
    c.set(key,!c.get(key));await c.save();const payload=buildPanel(c);delete payload.flags;return i.update(payload);
  }
  if(action==="channel"){
    c.levels.channelId=i.values[0];await c.save();
    return i.update(buildPanel(c));
  }
  if(action==="message"){
    const modal=new ModalBuilder().setCustomId("levels:savemessage").setTitle("Mensaje al subir de nivel");
    modal.addComponents(new ActionRowBuilder().addComponents(
      new TextInputBuilder().setCustomId("message").setLabel("Mensaje ({user}, {level}, {xp})")
        .setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(900).setValue(c.levels.message||"")
    ));
    return i.showModal(modal);
  }
  if(action==="savemessage"){
    c.levels.message=i.fields.getTextInputValue("message");await c.save();
    return i.reply({content:"✅ Mensaje de nivel guardado.",flags:MessageFlags.Ephemeral});
  }
}
module.exports={show,handleComponent};
