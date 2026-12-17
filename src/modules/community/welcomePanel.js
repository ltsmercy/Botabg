const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ModalBuilder,TextInputBuilder,TextInputStyle,ChannelSelectMenuBuilder,ChannelType,PermissionFlagsBits,AttachmentBuilder,MessageFlags}=require("discord.js");
const {renderWelcomeCard,renderGoodbyeCard}=require("./welcomeCard");
const GuildConfig=require("../../models/GuildConfig");
function buildPanel(c){
 const w=c.welcome,g=c.goodbye;
 const e=new EmbedBuilder().setColor(0x5865F2).setTitle("👋 ABG · Bienvenida y despedida")
  .setDescription(`**Bienvenida:** ${w.enabled?"Activada":"Desactivada"}\nCanal: ${w.channelId?`<#${w.channelId}>`:"No configurado"}\nMensaje: ${w.message}\nColor: ${w.color||"#5865F2"}\nImagen: ${w.imageUrl?"Configurada":"No configurada"}\nPie: ${w.footer||"Sin pie"}
Tarjeta gráfica: ${w.cardEnabled?"Activada":"Desactivada"}
Color tarjeta: ${w.cardAccentColor||"#5865F2"}
Avatar en tarjeta: ${w.cardShowAvatar===false?"Oculto":"Visible"}\n\n**Despedida:** ${g.enabled?"Activada":"Desactivada"}\nCanal: ${g.channelId?`<#${g.channelId}>`:"No configurado"}\nMensaje: ${g.message}\nTítulo: ${g.title||"👋 Hasta pronto"}\nColor: ${g.color||"#747F8D"}\nImagen: ${g.imageUrl?"Configurada":"No configurada"}\nPie: ${g.footer||"Sin pie"}`)
  .setFooter({text:"Variables: {user}, {username}, {server}, {count} · Diseño independiente para bienvenida y despedida"});
 const r1=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("welcome:togglein").setLabel(w.enabled?"Desactivar bienvenida":"Activar bienvenida").setStyle(w.enabled?ButtonStyle.Danger:ButtonStyle.Success),
  new ButtonBuilder().setCustomId("welcome:channelin").setLabel("Canal bienvenida").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:messagein").setLabel("Editar mensaje").setStyle(ButtonStyle.Secondary));
 const r2=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("welcome:toggleout").setLabel(g.enabled?"Desactivar despedida":"Activar despedida").setStyle(g.enabled?ButtonStyle.Danger:ButtonStyle.Success),
  new ButtonBuilder().setCustomId("welcome:channelout").setLabel("Canal despedida").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:messageout").setLabel("Editar mensaje").setStyle(ButtonStyle.Secondary));
 const r3=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("welcome:design").setLabel("Diseño de tarjeta").setEmoji("🎨").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:preview").setLabel("Vista previa").setEmoji("👁️").setStyle(ButtonStyle.Success));
 const r4=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("welcome:designout").setLabel("Diseño despedida").setEmoji("🎨").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:previewout").setLabel("Vista previa despedida").setEmoji("👁️").setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId("welcome:cardouttoggle").setLabel(g.cardEnabled?"Desactivar tarjeta salida":"Activar tarjeta salida").setEmoji("🖼️").setStyle(g.cardEnabled?ButtonStyle.Danger:ButtonStyle.Success),
  new ButtonBuilder().setCustomId("welcome:cardoutsettings").setLabel("Diseñar salida").setEmoji("🎨").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:cardoutpreview").setLabel("Previsualizar salida").setEmoji("👁️").setStyle(ButtonStyle.Success));
 const r5=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("welcome:cardtoggle").setLabel(w.cardEnabled?"Desactivar tarjeta":"Activar tarjeta").setEmoji("🖼️").setStyle(w.cardEnabled?ButtonStyle.Danger:ButtonStyle.Success),
  new ButtonBuilder().setCustomId("welcome:cardsettings").setLabel("Diseñar tarjeta").setEmoji("🎨").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId("welcome:cardavatar").setLabel(w.cardShowAvatar===false?"Mostrar avatar":"Ocultar avatar").setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId("welcome:cardpreview").setLabel("Previsualizar tarjeta").setEmoji("👁️").setStyle(ButtonStyle.Success));
 return {embeds:[e],components:[r1,r2,r3,r4,r5],flags:MessageFlags.Ephemeral};
}
async function show(i){
 if(!i.memberPermissions.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
 const c=await GuildConfig.findOne({guildId:i.guild.id})||await GuildConfig.create({guildId:i.guild.id});
 return i.reply(buildPanel(c));
}
async function handleComponent(i,client,action){
 if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor.",flags:MessageFlags.Ephemeral});
 const c=await GuildConfig.findOne({guildId:i.guild.id})||await GuildConfig.create({guildId:i.guild.id});
 if(action==="togglein"||action==="toggleout"){
  const key=action==="togglein"?"welcome.enabled":"goodbye.enabled";c.set(key,!c.get(key));await c.save();
  return i.update(buildPanel(c));
 }
 if(action==="channelin"||action==="channelout"){
  const key=action==="channelin"?"welcome":"goodbye";
  const select=new ChannelSelectMenuBuilder().setCustomId(`welcome:setchannel:${key}`).setPlaceholder("Selecciona un canal de texto").addChannelTypes(ChannelType.GuildText);
  return i.reply({content:"Selecciona el canal:",components:[new ActionRowBuilder().addComponents(select)],flags:MessageFlags.Ephemeral});
 }
 if(action==="setchannel"){
  const key=i.customId.split(":")[2],id=i.values[0];c.set(`${key}.channelId`,id);await c.save();
  return i.update({content:`✅ Canal configurado: <#${id}>`,components:[]});
 }
 if(action==="messagein"||action==="messageout"){
  const key=action==="messagein"?"welcome":"goodbye";
  const m=new ModalBuilder().setCustomId(`welcome:savemessage:${key}`).setTitle("Editar mensaje");
  m.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Título (opcional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200)),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("message").setLabel("Mensaje").setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(1800)));
  return i.showModal(m);
 }
 if(action==="savemessage"){
  const key=i.customId.split(":")[2],msg=i.fields.getTextInputValue("message"),title=i.fields.getTextInputValue("title");
  c.set(`${key}.message`,msg);if(key==="welcome"&&title)c.set("welcome.title",title);
  await c.save();return i.reply({content:"✅ Mensaje guardado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="cardtoggle"){
  c.welcome.cardEnabled=!c.welcome.cardEnabled;await c.save();return i.update(buildPanel(c));
 }
 if(action==="cardouttoggle"){
  c.goodbye.cardEnabled=!c.goodbye.cardEnabled;await c.save();return i.update(buildPanel(c));
 }
 if(action==="cardoutsettings"){
  const m=new ModalBuilder().setCustomId("welcome:savecardout").setTitle("Diseñar tarjeta de despedida");
  m.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color HEX de acento").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7).setValue(c.goodbye.cardAccentColor||"#747F8D")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("background").setLabel("Fondo HTTPS (opcional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500).setValue(c.goodbye.cardBackgroundUrl||"")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("subtitle").setLabel("Texto secundario").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(60).setValue(c.goodbye.cardSubtitle||"¡Esperamos verte pronto!")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("avatar").setLabel("Mostrar avatar: sí/no").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(3).setValue(c.goodbye.cardShowAvatar===false?"no":"si")));
  return i.showModal(m);
 }
 if(action==="savecardout"){
  const color=i.fields.getTextInputValue("color").trim()||"#747F8D";
  const background=i.fields.getTextInputValue("background").trim();
  const subtitle=i.fields.getTextInputValue("subtitle").trim()||"¡Esperamos verte pronto!";
  const avatar=i.fields.getTextInputValue("avatar").trim().toLowerCase();
  if(!/^#[0-9A-Fa-f]{6}$/.test(color))return i.reply({content:"❌ El color debe tener formato HEX, por ejemplo #747F8D.",flags:MessageFlags.Ephemeral});
  if(background&&!/^https:\/\/\S+$/i.test(background))return i.reply({content:"❌ El fondo debe ser una URL HTTPS válida.",flags:MessageFlags.Ephemeral});
  if(avatar&&!["si","sí","no"].includes(avatar))return i.reply({content:"❌ En avatar escribe «si» o «no».",flags:MessageFlags.Ephemeral});
  c.goodbye.cardAccentColor=color;c.goodbye.cardBackgroundUrl=background||null;c.goodbye.cardSubtitle=subtitle;c.goodbye.cardShowAvatar=avatar==="no"?false:true;await c.save();
  return i.reply({content:"✅ Diseño de tarjeta de despedida guardado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="cardoutpreview"){
  try{
   const buffer=await renderGoodbyeCard(i.member,c.goodbye);
   const file=new AttachmentBuilder(buffer,{name:"abg-goodbye-preview.png"});
   return i.reply({content:"Vista previa de la tarjeta de despedida:",files:[file],flags:MessageFlags.Ephemeral});
  }catch(error){console.error("[GoodbyeCard] Preview:",error);return i.reply({content:"❌ No se pudo generar la tarjeta de despedida. Comprueba que @napi-rs/canvas esté instalado.",flags:MessageFlags.Ephemeral});}
 }
 if(action==="cardavatar"){
  c.welcome.cardShowAvatar=c.welcome.cardShowAvatar===false;await c.save();return i.update(buildPanel(c));
 }
 if(action==="cardsettings"){
  const m=new ModalBuilder().setCustomId("welcome:savecard").setTitle("Diseñar tarjeta gráfica");
  m.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color HEX de acento").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7).setValue(c.welcome.cardAccentColor||"#5865F2")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("background").setLabel("Fondo HTTPS (opcional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500).setValue(c.welcome.cardBackgroundUrl||"")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("subtitle").setLabel("Texto secundario").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(60).setValue(c.welcome.cardSubtitle||"¡Qué bueno tenerte aquí!")));
  return i.showModal(m);
 }
 if(action==="savecard"){
  const color=i.fields.getTextInputValue("color").trim()||"#5865F2";
  const background=i.fields.getTextInputValue("background").trim();
  const subtitle=i.fields.getTextInputValue("subtitle").trim()||"¡Qué bueno tenerte aquí!";
  if(!/^#[0-9A-Fa-f]{6}$/.test(color))return i.reply({content:"❌ El color debe tener formato HEX, por ejemplo #5865F2.",flags:MessageFlags.Ephemeral});
  if(background&&!/^https:\/\/\S+$/i.test(background))return i.reply({content:"❌ El fondo debe ser una URL HTTPS válida.",flags:MessageFlags.Ephemeral});
  c.welcome.cardAccentColor=color;c.welcome.cardBackgroundUrl=background||null;c.welcome.cardSubtitle=subtitle;await c.save();
  return i.reply({content:"✅ Diseño de tarjeta guardado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="cardpreview"){
  try{
   const buffer=await renderWelcomeCard(i.member,c.welcome);
   const file=new AttachmentBuilder(buffer,{name:"abg-welcome-preview.png"});
   return i.reply({content:"Vista previa de la tarjeta gráfica:",files:[file],flags:MessageFlags.Ephemeral});
  }catch(error){console.error("[WelcomeCard] Preview:",error);return i.reply({content:"❌ No se pudo generar la tarjeta. Comprueba que @napi-rs/canvas esté instalado.",flags:MessageFlags.Ephemeral});}
 }
 if(action==="design"){
  const m=new ModalBuilder().setCustomId("welcome:savedesign").setTitle("Diseño de tarjeta de bienvenida");
  m.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color HEX (ej. #5865F2)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7).setValue(c.welcome.color||"#5865F2")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("image").setLabel("URL de imagen/banner (opcional)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500).setValue(c.welcome.imageUrl||"")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("footer").setLabel("Texto del pie").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setValue(c.welcome.footer||"")));
  return i.showModal(m);
 }
 if(action==="designout"){
  const m=new ModalBuilder().setCustomId("welcome:savedesignout").setTitle("Diseño de despedida");
  m.addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Título").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setValue(c.goodbye.title||"👋 Hasta pronto")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color HEX (ej. #747F8D)").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(7).setValue(c.goodbye.color||"#747F8D")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("image").setLabel("URL HTTPS de imagen/banner").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(500).setValue(c.goodbye.imageUrl||"")),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("footer").setLabel("Texto del pie").setStyle(TextInputStyle.Short).setRequired(false).setMaxLength(200).setValue(c.goodbye.footer||"")));
  return i.showModal(m);
 }
 if(action==="savedesignout"){
  const title=i.fields.getTextInputValue("title").trim()||"👋 Hasta pronto";
  const color=i.fields.getTextInputValue("color").trim()||"#747F8D";
  const image=i.fields.getTextInputValue("image").trim();
  const footer=i.fields.getTextInputValue("footer").trim();
  if(!/^#[0-9A-Fa-f]{6}$/.test(color))return i.reply({content:"❌ El color debe tener formato HEX, por ejemplo #747F8D.",flags:MessageFlags.Ephemeral});
  if(image&&!/^https:\/\/\S+$/i.test(image))return i.reply({content:"❌ La imagen debe usar una URL HTTPS válida.",flags:MessageFlags.Ephemeral});
  c.goodbye.title=title;c.goodbye.color=color;c.goodbye.imageUrl=image||null;c.goodbye.footer=footer;await c.save();
  return i.reply({content:"✅ Diseño de despedida actualizado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="previewout"){
  const replace=t=>String(t||"").replaceAll("{user}",`${i.member}`).replaceAll("{username}",i.user.username).replaceAll("{server}",i.guild.name).replaceAll("{count}",String(i.guild.memberCount));
  const e=new EmbedBuilder().setColor(c.goodbye.color||"#747F8D").setTitle(replace(c.goodbye.title||"👋 Hasta pronto")).setDescription(replace(c.goodbye.message)).setThumbnail(i.user.displayAvatarURL()).setFooter({text:replace(c.goodbye.footer||"ABG • Despedida")});
  if(c.goodbye.imageUrl)e.setImage(c.goodbye.imageUrl);
  return i.reply({content:"Vista previa de la despedida:",embeds:[e],flags:MessageFlags.Ephemeral});
 }
 if(action==="savedesign"){
  const color=i.fields.getTextInputValue("color").trim()||"#5865F2";
  const image=i.fields.getTextInputValue("image").trim();
  const footer=i.fields.getTextInputValue("footer").trim();
  if(!/^#[0-9A-Fa-f]{6}$/.test(color))return i.reply({content:"❌ El color debe tener formato HEX, por ejemplo #5865F2.",flags:MessageFlags.Ephemeral});
  if(image&&!/^https:\/\/\S+$/i.test(image))return i.reply({content:"❌ La imagen debe usar una URL HTTPS válida.",flags:MessageFlags.Ephemeral});
  c.welcome.color=color;c.welcome.imageUrl=image||null;c.welcome.footer=footer;await c.save();
  return i.reply({content:"✅ Diseño de bienvenida actualizado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="preview"){
  const member=i.member;
  const replace=t=>String(t||"").replaceAll("{user}",`${member}`).replaceAll("{username}",i.user.username).replaceAll("{server}",i.guild.name).replaceAll("{count}",String(i.guild.memberCount));
  const e=new EmbedBuilder().setColor(c.welcome.color||"#5865F2").setTitle(replace(c.welcome.title||"¡Nuevo miembro!")).setDescription(replace(c.welcome.message)).setThumbnail(i.user.displayAvatarURL()).setFooter({text:replace(c.welcome.footer||"ABG • Bienvenida")});
  if(c.welcome.imageUrl)e.setImage(c.welcome.imageUrl);
  return i.reply({content:"Vista previa de la tarjeta:",embeds:[e],flags:MessageFlags.Ephemeral});
 }
}
module.exports={show,handleComponent};
