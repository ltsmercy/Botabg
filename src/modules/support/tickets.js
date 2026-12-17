const path=require("node:path");
const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType,PermissionFlagsBits,StringSelectMenuBuilder,ChannelSelectMenuBuilder,RoleSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,AttachmentBuilder,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");const Ticket=require("../../models/Ticket");
const BRAND=0x5865F2;
const HEX=/^#[0-9A-Fa-f]{6}$/;
function colorOf(value){return HEX.test(value||"")?parseInt(value.slice(1),16):BRAND;}
function ticketEmbed(title,description,color=BRAND){return new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setFooter({text:"ABG • Centro de soporte"}).setTimestamp();}
function ephemeralEmbed(title,description,color=BRAND){return {embeds:[ticketEmbed(title,description,color)],flags:MessageFlags.Ephemeral};}
function canManage(i){return i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)||i.memberPermissions?.has(PermissionFlagsBits.Administrator);}
function settingsEmbed(c){const t=c.tickets||{};return new EmbedBuilder().setColor(colorOf(t.panelColor)).setTitle("🎛️ ABG · Configuración de tickets").setDescription("Administra el sistema de soporte desde este menú. Los cambios se guardan en MongoDB y se aplican al publicar el panel.").addFields(
{name:"Estado",value:t.enabled?"🟢 Activado":"🔴 Desactivado",inline:true},
{name:"Categoría",value:t.categoryId?`<#${t.categoryId}>`:"Sin configurar",inline:true},
{name:"Canal de registros",value:t.logChannelId?`<#${t.logChannelId}>`:"Sin configurar",inline:true},
{name:"Roles de soporte",value:t.supportRoleIds?.length?t.supportRoleIds.map(x=>`<@&${x}>`).join(" "):"Sin roles asignados",inline:false},
{name:"Límite por usuario",value:String(t.maxOpenPerUser||1),inline:true},
{name:"Diseño del panel",value:`**${t.panelTitle||"🎫 Centro de soporte ABG"}**\n${t.panelDescription||"Descripción pendiente"}`.slice(0,1024),inline:false},
{name:"Botón",value:`${t.buttonEmoji||"🎟️"} ${t.buttonLabel||"Abrir ticket"}`,inline:true}
).setFooter({text:"ABG • Configuración interactiva de tickets"});}
async function showSettings(i){if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas el permiso **Gestionar servidor** para configurar los tickets.",0xED4245));const c=await cfg(i.guild.id);const rows=[
new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:category").setPlaceholder("Seleccionar categoría de tickets").setChannelTypes(ChannelType.GuildCategory)),
new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:logs").setPlaceholder("Seleccionar canal de registros").setChannelTypes(ChannelType.GuildText)),
new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("ticketcfg:roles").setPlaceholder("Seleccionar roles de soporte").setMinValues(0).setMaxValues(10)),
new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ticketcfg:action").setPlaceholder("Más opciones de configuración").addOptions([{label:"Editar diseño del embed",value:"design",emoji:"🎨"},{label:"Configurar límite de tickets",value:"limit",emoji:"🔢"},{label:"Vista previa del panel",value:"preview",emoji:"👁️"},{label:"Publicar / actualizar panel",value:"publish",emoji:"📢"},{label:"Activar / desactivar sistema",value:"toggle",emoji:"⚙️"}]))
];const payload={embeds:[settingsEmbed(c)],components:rows,flags:MessageFlags.Ephemeral};if(i.deferred||i.replied)return i.editReply(payload);return i.reply(payload);}
function panelPayload(c){const t=c.tickets||{};const embed=new EmbedBuilder().setColor(colorOf(t.panelColor)).setTitle(t.panelTitle||"🎫 Centro de soporte ABG").setDescription(t.panelDescription||"¿Necesitas ayuda? Abre un ticket privado.").addFields({name:"🔒 Atención privada",value:"Solo tú y el equipo de soporte podrán ver tu conversación."},{name:"⚡ Atención organizada",value:"Nuestro equipo revisará tu solicitud lo antes posible."}).setImage("attachment://abg-support-banner.png").setFooter({text:"ABG • Soporte · No compartas información sensible"});const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:open").setLabel((t.buttonLabel||"Abrir ticket").slice(0,80)).setEmoji(t.buttonEmoji||"🎟️").setStyle(ButtonStyle.Success));return {embeds:[embed],components:[row],files:[new AttachmentBuilder(path.join(__dirname,"../../assets/abg-support-banner.png"),{name:"abg-support-banner.png"})]};}

async function cfg(guildId){return (await GuildConfig.findOne({guildId}))||await GuildConfig.create({guildId});}
function ticketControls(){return [
 new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:claim").setLabel("Reclamar").setEmoji("🙋").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("ticket:add").setLabel("Añadir usuario").setEmoji("➕").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticket:transcript").setLabel("Transcripción").setEmoji("📄").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticket:close").setLabel("Cerrar ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger)),
 new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ticket:priority-select").setPlaceholder("Cambiar prioridad (solo soporte)").addOptions([{label:"Baja",value:"low",emoji:"🟢"},{label:"Normal",value:"normal",emoji:"🔵"},{label:"Alta",value:"high",emoji:"🟠"},{label:"Urgente",value:"urgent",emoji:"🔴"}]))
 ];}
function isSupport(member,c){return member.permissions.has(PermissionFlagsBits.Administrator)||member.permissions.has(PermissionFlagsBits.ManageChannels)||(c.tickets?.supportRoleIds||[]).some(id=>member.roles.cache.has(id));}
async function publishPanel(i){const c=await cfg(i.guild.id);if(!c.tickets?.enabled||!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Configuración pendiente","Primero configura el sistema desde `/ticket-config`.",0xFEE75C));const msg=await i.channel.send(panelPayload(c));c.tickets.panelChannelId=i.channel.id;c.tickets.panelMessageId=msg.id;await c.save();return i.reply({content:"✅ Panel de tickets publicado.",flags:MessageFlags.Ephemeral});}
async function configure(i){const c=await cfg(i.guild.id);const category=i.options.getChannel("categoria");const logs=i.options.getChannel("registros");const role=i.options.getRole("rol-soporte");const limit=i.options.getInteger("limite");if(category)c.tickets.categoryId=category.id;if(logs)c.tickets.logChannelId=logs.id;if(role&&!c.tickets.supportRoleIds.includes(role.id))c.tickets.supportRoleIds.push(role.id);if(limit)c.tickets.maxOpenPerUser=limit;c.tickets.enabled=Boolean(c.tickets.categoryId);await c.save();return i.reply({content:`✅ Configuración guardada.\nCategoría: ${c.tickets.categoryId?`<#${c.tickets.categoryId}>`:"No configurada"}\nRegistros: ${c.tickets.logChannelId?`<#${c.tickets.logChannelId}>`:"No configurado"}\nRoles de soporte: ${c.tickets.supportRoleIds.length}\nTickets abiertos por usuario: ${c.tickets.maxOpenPerUser}`,flags:MessageFlags.Ephemeral});}
async function openTicket(i){const c=await cfg(i.guild.id);if(!c.tickets?.enabled||!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Sistema no configurado","El equipo administrativo debe completar la configuración de tickets.",0xFEE75C));const existing=await Ticket.countDocuments({guildId:i.guild.id,openerId:i.user.id,status:"open"});if(existing>=c.tickets.maxOpenPerUser)return i.reply({content:`Ya tienes ${existing} ticket(s) abierto(s).`,flags:MessageFlags.Ephemeral});await i.showModal(new ModalBuilder().setCustomId("ticket:open-modal").setTitle("Abrir ticket").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("subject").setLabel("¿En qué podemos ayudarte?").setStyle(TextInputStyle.Paragraph).setMaxLength(500).setRequired(true))));}
async function createTicket(i){const c=await cfg(i.guild.id);const subject=i.fields.getTextInputValue("subject");const perms=[{id:i.guild.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]}];for(const id of c.tickets.supportRoleIds)perms.push({id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]});const channel=await i.guild.channels.create({name:`ticket-${i.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g,"-").slice(0,90),type:ChannelType.GuildText,parent:c.tickets.categoryId,permissionOverwrites:perms,topic:`ABG ticket | usuario:${i.user.id}`});await Ticket.create({guildId:i.guild.id,channelId:channel.id,openerId:i.user.id,subject});const embed=ticketEmbed("🎫 Solicitud de soporte",`Hola ${i.user}, gracias por contactar con soporte.\n\n**Motivo:**\n${subject}`).setColor(colorOf(c.tickets.panelColor)).addFields({name:"Estado",value:"🟢 Abierto",inline:true},{name:"Solicitante",value:`${i.user}`,inline:true}).setFooter({text:"ABG • Soporte"}).setTimestamp();await channel.send({content:`${i.user} ${c.tickets.supportRoleIds.map(id=>`<@&${id}>`).join(" ")}`,embeds:[embed],components:ticketControls(),allowedMentions:{users:[i.user.id],roles:c.tickets.supportRoleIds}});return i.reply(ephemeralEmbed("✅ Ticket creado",`Tu canal privado está listo: ${channel}`,0x57F287));}
async function buildTranscript(channel){
 let all=[],before;
 for(let page=0;page<10;page++){
  const batch=await channel.messages.fetch({limit:100,before}).catch(()=>null);
  if(!batch?.size)break;
  all.push(...batch.values());before=batch.last().id;
  if(batch.size<100)break;
 }
 all.sort((a,b)=>a.createdTimestamp-b.createdTimestamp);
 const lines=all.map(m=>`[${new Date(m.createdTimestamp).toISOString()}] ${m.author?.tag||"Usuario"}: ${m.content||"[sin texto]"}${m.attachments?.size?" | Archivos: "+[...m.attachments.values()].map(a=>a.url).join(", "):""}`);
 return new AttachmentBuilder(Buffer.from(lines.join("\\n")||"Sin mensajes","utf8"),{name:`ticket-${channel.id}.txt`});
}
async function handleSettings(i,action){
 if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas **Gestionar servidor**.",0xED4245));
 const c=await cfg(i.guild.id);c.tickets=c.tickets||{};
 if(action==="category"){c.tickets.categoryId=i.values[0];c.tickets.enabled=true;await c.save();return i.update({embeds:[settingsEmbed(c)]});}
 if(action==="logs"){c.tickets.logChannelId=i.values[0];await c.save();return i.update({embeds:[settingsEmbed(c)]});}
 if(action==="roles"){c.tickets.supportRoleIds=i.values;await c.save();return i.update({embeds:[settingsEmbed(c)]});}
 if(action==="action"){
  const choice=i.values[0];
  if(choice==="toggle"){c.tickets.enabled=!c.tickets.enabled;await c.save();return i.update({embeds:[settingsEmbed(c)]});}
  if(choice==="preview"){return i.reply({...panelPayload(c),flags:MessageFlags.Ephemeral});}
  if(choice==="publish"){if(!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Falta la categoría","Selecciona primero la categoría donde se crearán los tickets.",0xFEE75C));const msg=await i.channel.send(panelPayload(c));c.tickets.panelChannelId=i.channel.id;c.tickets.panelMessageId=msg.id;await c.save();return i.reply(ephemeralEmbed("📢 Panel publicado",`El panel de tickets se publicó correctamente en ${msg.channel}.`,0x57F287));}
  if(choice==="design"){const m=new ModalBuilder().setCustomId("ticketcfg:design-modal").setTitle("Diseño del panel de tickets").addComponents(
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("title").setLabel("Título del embed").setStyle(TextInputStyle.Short).setMaxLength(256).setValue(c.tickets.panelTitle||"🎫 Centro de soporte ABG").setRequired(true)),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("description").setLabel("Descripción del embed").setStyle(TextInputStyle.Paragraph).setMaxLength(1800).setValue(c.tickets.panelDescription||"¿Necesitas ayuda? Abre un ticket privado.").setRequired(true)),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("color").setLabel("Color HEX (ejemplo #5865F2)").setStyle(TextInputStyle.Short).setMaxLength(7).setValue(c.tickets.panelColor||"#5865F2").setRequired(true)),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("button").setLabel("Texto del botón").setStyle(TextInputStyle.Short).setMaxLength(80).setValue(c.tickets.buttonLabel||"Abrir ticket").setRequired(true)),
   new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("emoji").setLabel("Emoji del botón").setStyle(TextInputStyle.Short).setMaxLength(emojiMax()).setValue(c.tickets.buttonEmoji||"🎟️").setRequired(true)));return i.showModal(m);}
  if(choice==="limit"){const m=new ModalBuilder().setCustomId("ticketcfg:limit-modal").setTitle("Límite de tickets").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("limit").setLabel("Tickets abiertos por usuario (1-5)").setStyle(TextInputStyle.Short).setMaxLength(1).setValue(String(c.tickets.maxOpenPerUser||1)).setRequired(true)));return i.showModal(m);}
 }
 return showSettings(i);
}
function emojiMax(){return 16;}
async function handleSettingsModal(i,action){if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas **Gestionar servidor**.",0xED4245));const c=await cfg(i.guild.id);if(action==="design"){
 const color=i.fields.getTextInputValue("color").trim();if(!HEX.test(color))return i.reply(ephemeralEmbed("❌ Color inválido","Usa un color HEX válido, por ejemplo `#5865F2`.",0xED4245));
 c.tickets.panelTitle=i.fields.getTextInputValue("title");c.tickets.panelDescription=i.fields.getTextInputValue("description");c.tickets.panelColor=color;c.tickets.buttonLabel=i.fields.getTextInputValue("button");c.tickets.buttonEmoji=i.fields.getTextInputValue("emoji");await c.save();return i.reply(ephemeralEmbed("🎨 Diseño guardado","La apariencia del panel se actualizó. Usa **Vista previa** para revisarla y luego publícala.",0x57F287));}
 if(action==="limit"){const n=Number(i.fields.getTextInputValue("limit"));if(!Number.isInteger(n)||n<1||n>5)return i.reply(ephemeralEmbed("❌ Límite inválido","El valor debe ser un número entre 1 y 5.",0xED4245));c.tickets.maxOpenPerUser=n;await c.save();return i.reply(ephemeralEmbed("🔢 Límite actualizado",`Cada usuario podrá tener hasta **${n}** ticket(s) abierto(s).`,0x57F287));}}
async function handleComponent(i){if(i.customId.startsWith("ticketcfg:")){const [,action]=i.customId.split(":");if(i.isModalSubmit())return handleSettingsModal(i,action.replace("-modal",""));return handleSettings(i,action);}const action=i.customId.split(":")[1];if(action==="open")return openTicket(i);if(action==="open-modal")return createTicket(i);const t=await Ticket.findOne({channelId:i.channelId,guildId:i.guildId,status:"open"});if(!t)return i.reply({content:"Este ticket ya está cerrado o no existe.",flags:MessageFlags.Ephemeral});const c=await cfg(i.guildId);const support=isSupport(i.member,c);
if(action==="priority-select"){if(!support)return i.reply({content:"Solo el equipo de soporte puede cambiar la prioridad.",flags:MessageFlags.Ephemeral});t.priority=i.values[0];await t.save();const labels={low:"🟢 Baja",normal:"🔵 Normal",high:"🟠 Alta",urgent:"🔴 Urgente"};return i.reply(ephemeralEmbed("⚡ Prioridad actualizada",`La prioridad del ticket ahora es **${labels[t.priority]}**.`,0x57F287));}
if(action==="claim"){if(!support)return i.reply({content:"Solo el equipo de soporte puede reclamar tickets.",flags:MessageFlags.Ephemeral});if(t.claimedBy&&t.claimedBy!==i.user.id)return i.reply({content:`Este ticket ya fue reclamado por <@${t.claimedBy}>.`,flags:MessageFlags.Ephemeral});t.claimedBy=i.user.id;await t.save();return i.reply({embeds:[ticketEmbed("🙋 Ticket asignado",`${i.user} se ha hecho cargo de esta solicitud.`)],allowedMentions:{users:[i.user.id]}});}
if(action==="add"){if(!support&&i.user.id!==t.openerId)return i.reply({content:"No tienes permiso para añadir usuarios.",flags:MessageFlags.Ephemeral});return i.showModal(new ModalBuilder().setCustomId("ticket:add-modal").setTitle("Añadir usuario").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("userId").setLabel("ID del usuario de Discord").setPlaceholder("123456789012345678").setStyle(TextInputStyle.Short).setRequired(true))));}
if(action==="add-modal"){const id=i.fields.getTextInputValue("userId").trim().replace(/[<@!>]/g,"");const member=await i.guild.members.fetch(id).catch(()=>null);if(!member)return i.reply({content:"No encontré ese usuario en este servidor.",flags:MessageFlags.Ephemeral});await i.channel.permissionOverwrites.edit(member.id,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true,AttachFiles:true});return i.reply({embeds:[ticketEmbed("➕ Usuario añadido",`${member} ya puede participar en este ticket.`)],allowedMentions:{users:[member.id]}});}
if(action==="transcript"){if(!support&&i.user.id!==t.openerId)return i.reply({content:"No tienes permiso para generar la transcripción.",flags:MessageFlags.Ephemeral});await i.deferReply({flags:MessageFlags.Ephemeral});let msgs=[];let before;for(let page=0;page<10;page++){const batch=await i.channel.messages.fetch({limit:100,before});if(!batch.size)break;msgs.push(...batch.values());before=batch.last().id;if(batch.size<100)break;}msgs=msgs.sort((a,b)=>a.createdTimestamp-b.createdTimestamp);const lines=msgs.map(m=>`[${new Date(m.createdTimestamp).toISOString()}] ${m.author.tag}: ${m.content||"[sin texto]"}${m.attachments.size?" | Archivos: "+[...m.attachments.values()].map(a=>a.url).join(", "):""}`);const file=new AttachmentBuilder(Buffer.from(lines.join("\n")||"Sin mensajes","utf8"),{name:`transcripcion-${i.channelId}.txt`});return i.editReply({content:"📄 Transcripción generada (hasta 1.000 mensajes).",files:[file]});}
if(action==="close"){
 if(!support&&i.user.id!==t.openerId)return i.reply({content:"Solo el solicitante o soporte puede cerrar este ticket.",flags:MessageFlags.Ephemeral});
 await i.deferReply();
 t.status="closed";t.closedAt=new Date();t.closeReason="Cerrado por "+i.user.tag;await t.save();
 const transcript=await buildTranscript(i.channel);
 const logEmbed=new EmbedBuilder().setColor(0xED4245).setTitle("🔒 Ticket cerrado").addFields(
  {name:"Canal",value:`${i.channel.name} (${i.channel.id})`,inline:true},
  {name:"Solicitante",value:`<@${t.openerId}>`,inline:true},
  {name:"Cerrado por",value:`${i.user}`,inline:true},
  {name:"Prioridad",value:({low:"Baja",normal:"Normal",high:"Alta",urgent:"Urgente"})[t.priority]||"Normal",inline:true},
  {name:"Motivo original",value:String(t.subject||"Sin motivo").slice(0,1024)}
 ).setTimestamp();
 if(c.tickets.logChannelId){
  const log=i.guild.channels.cache.get(c.tickets.logChannelId)||await i.guild.channels.fetch(c.tickets.logChannelId).catch(()=>null);
  if(log?.isTextBased())await log.send({embeds:[logEmbed],files:[transcript]}).catch(e=>console.error("[Tickets] Error al guardar transcripción:",e.message));
 }
 await i.channel.send({embeds:[new EmbedBuilder().setColor(0xED4245).setTitle("🔒 Ticket cerrado").setDescription(`Cerrado por ${i.user}. La transcripción se envió al canal de registros si está configurado. Este canal se eliminará en 10 segundos.`).setTimestamp()]}).catch(()=>{});
 await i.editReply("Ticket cerrado. Se intentó guardar la transcripción en el canal de registros.");
 setTimeout(()=>i.channel.delete("Ticket cerrado").catch(()=>{}),10000);
}}
module.exports={publishPanel,configure,showSettings,handleComponent};
