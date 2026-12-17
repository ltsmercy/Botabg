const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ModalBuilder,TextInputBuilder,TextInputStyle,PermissionFlagsBits,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
async function config(i){return await GuildConfig.findOne({guildId:i.guild.id})||await GuildConfig.create({guildId:i.guild.id});}
function build(c){
 const a=c.automod;
 const e=new EmbedBuilder().setColor(a.enabled?0x2ECC71:0x747F8D).setTitle("🛡️ ABG · Centro de AutoMod")
  .setDescription(`**Estado:** ${a.enabled?"🟢 Activado":"🔴 Desactivado"}\n\n**Filtros**\nAntispam: ${a.antiSpam?"✅":"❌"} · Enlaces: ${a.antiLinks?"✅":"❌"}\nInvitaciones: ${a.antiInvites?"✅":"❌"} · Mayúsculas: ${a.antiCaps?"✅":"❌"}\nPalabras bloqueadas: **${(a.badWords||[]).length}**\nLímite de menciones: **${a.maxMentions??5}**\nSpam: **${a.spamMessages??5}** mensajes / **${a.spamWindowSeconds??7}** s\nExcepciones: **${(a.ignoredChannelIds||[]).length}** canales · **${(a.ignoredRoleIds||[]).length}** roles`)
  .setFooter({text:"Los cambios se guardan automáticamente en MongoDB."});
 const rows=[
  new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId("auto:toggle").setLabel(a.enabled?"Desactivar":"Activar").setStyle(a.enabled?ButtonStyle.Danger:ButtonStyle.Success),
   new ButtonBuilder().setCustomId("auto:spam").setLabel("Antispam").setStyle(a.antiSpam?ButtonStyle.Primary:ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:links").setLabel("Enlaces").setStyle(a.antiLinks?ButtonStyle.Primary:ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:invites").setLabel("Invitaciones").setStyle(a.antiInvites?ButtonStyle.Primary:ButtonStyle.Secondary)),
  new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId("auto:caps").setLabel("Mayúsculas").setStyle(a.antiCaps?ButtonStyle.Primary:ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:words").setLabel("Palabras").setStyle(ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:mentions").setLabel("Menciones").setStyle(ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:thresholds").setLabel("Umbrales").setStyle(ButtonStyle.Secondary),
   new ButtonBuilder().setCustomId("auto:exemptions").setLabel("Excepciones").setStyle(ButtonStyle.Secondary))
 ];
 return {embeds:[e],components:rows};
}
async function show(i){
 if(!i.memberPermissions.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas **Administrar servidor**.",flags:MessageFlags.Ephemeral});
 const c=await config(i);return i.reply({...build(c),flags:MessageFlags.Ephemeral});
}
async function handleComponent(i,client,action){
 if(!i.memberPermissions.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas **Administrar servidor**.",flags:MessageFlags.Ephemeral});
 const c=await config(i),a=c.automod;
 const key={toggle:"enabled",spam:"antiSpam",links:"antiLinks",invites:"antiInvites",caps:"antiCaps"}[action];
 if(key){c.set(`automod.${key}`,!a[key]);await c.save();return i.update(build(c));}
 const modal=new ModalBuilder();
 if(action==="words"){
  modal.setCustomId("auto:save:words").setTitle("Palabras bloqueadas");
  modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("value").setLabel("Palabras separadas por coma").setStyle(TextInputStyle.Paragraph).setRequired(false).setValue((a.badWords||[]).join(", ").slice(0,4000))));
 }else if(action==="mentions"){
  modal.setCustomId("auto:save:mentions").setTitle("Límite de menciones");
  modal.addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("value").setLabel("Máximo permitido (1-50)").setStyle(TextInputStyle.Short).setRequired(true).setValue(String(a.maxMentions??5))));
 }else if(action==="thresholds"){
  modal.setCustomId("auto:save:thresholds").setTitle("Umbrales antispam");
  modal.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("count").setLabel("Mensajes para activar (2-20)").setStyle(TextInputStyle.Short).setRequired(true).setValue(String(a.spamMessages??5))),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("window").setLabel("Ventana en segundos (2-60)").setStyle(TextInputStyle.Short).setRequired(true).setValue(String(a.spamWindowSeconds??7))));
 }else if(action==="exemptions"){
  modal.setCustomId("auto:save:exemptions").setTitle("Excepciones AutoMod");
  modal.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("channels").setLabel("IDs de canales separados por coma").setStyle(TextInputStyle.Paragraph).setRequired(false).setValue((a.ignoredChannelIds||[]).join(",").slice(0,4000))),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("roles").setLabel("IDs de roles separados por coma").setStyle(TextInputStyle.Paragraph).setRequired(false).setValue((a.ignoredRoleIds||[]).join(",").slice(0,4000))));
 }else if(action==="save"){
  const kind=i.customId.split(":")[2],value=i.fields.getTextInputValue("value");
  if(kind==="words")c.set("automod.badWords",value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,100));
  if(kind==="mentions"){const n=Number(value);if(!Number.isInteger(n)||n<1||n>50)return i.reply({content:"Usa un número entre 1 y 50.",flags:MessageFlags.Ephemeral});c.set("automod.maxMentions",n);}
  if(kind==="thresholds"){
   const count=Number(i.fields.getTextInputValue("count")),window=Number(i.fields.getTextInputValue("window"));
   if(!Number.isInteger(count)||count<2||count>20||!Number.isInteger(window)||window<2||window>60)return i.reply({content:"Valores inválidos. Mensajes: 2-20; ventana: 2-60 segundos.",flags:MessageFlags.Ephemeral});
   c.set("automod.spamMessages",count);c.set("automod.spamWindowSeconds",window);
  }
  if(kind==="exemptions"){
   const parse=id=>[...new Set(id.split(",").map(x=>x.trim()).filter(x=>/^\d{17,20}$/.test(x)))].slice(0,50);
   c.set("automod.ignoredChannelIds",parse(i.fields.getTextInputValue("channels")));
   c.set("automod.ignoredRoleIds",parse(i.fields.getTextInputValue("roles")));
  }
  await c.save();return i.reply({...build(c),flags:MessageFlags.Ephemeral});
 }
 return i.showModal(modal);
}
module.exports={show,handleComponent};
