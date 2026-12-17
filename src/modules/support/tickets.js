const path=require("node:path");
const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType,PermissionFlagsBits,StringSelectMenuBuilder,ChannelSelectMenuBuilder,RoleSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,AttachmentBuilder,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");const Ticket=require("../../models/Ticket");
const BRAND=0x5865F2;
const HEX=/^#[0-9A-Fa-f]{6}$/;
function colorOf(value){return HEX.test(value||"")?parseInt(value.slice(1),16):BRAND;}
function ticketEmbed(title,description,color=BRAND){return new EmbedBuilder().setColor(color).setTitle(title).setDescription(description).setFooter({text:"ABG • Centro de soporte"}).setTimestamp();}
function ephemeralEmbed(title,description,color=BRAND){return {embeds:[ticketEmbed(title,description,color)],flags:MessageFlags.Ephemeral};}
function canManage(i){return i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)||i.memberPermissions?.has(PermissionFlagsBits.Administrator);}
function settingsEmbed(c){const t=c.tickets||{};return new EmbedBuilder().setColor(colorOf(t.panelColor)).setTitle("⚙️ ABG · Configuración de tickets").setDescription("**CENTRO DE CONFIGURACIÓN**\nPersonaliza el sistema de soporte, administra el equipo y prepara el panel público. Usa los selectores y el menú inferior para modificar cada apartado.").setImage("attachment://abg-ticket-config-banner.png").addFields(
{name:"🟢 Estado del sistema",value:t.enabled?"**ACTIVADO** · Recibiendo solicitudes":"**DESACTIVADO** · No acepta solicitudes",inline:true},
{name:"📁 Categoría",value:t.categoryId?`<#${t.categoryId}>`:"⚠️ Pendiente",inline:true},
{name:"📋 Registros",value:t.logChannelId?`<#${t.logChannelId}>`:"No configurado",inline:true},
{name:"📢 Canal del panel",value:t.panelChannelId?`<#${t.panelChannelId}>`:"Se usará el canal actual",inline:true},
{name:"🛡️ Equipo de soporte",value:t.supportRoleIds?.length?t.supportRoleIds.map(x=>`<@&${x}>`).join(" · "):"Aún no hay roles asignados",inline:true},
{name:"🔢 Límite por usuario",value:`**${t.maxOpenPerUser||1}** ticket(s) abierto(s)`,inline:true},
{name:"🎨 Apariencia del panel público",value:`**${t.panelTitle||"🎫 Centro de soporte ABG"}**\n${t.panelDescription||"¿Necesitas ayuda? Abre un ticket privado."}`.slice(0,1024),inline:false},
{name:"🔘 Botón de apertura",value:`${t.buttonEmoji||"🎟️"} **${t.buttonLabel||"Abrir ticket"}**`,inline:true},
{name:"🧭 Cómo configurarlo",value:"1. Selecciona categoría, registros y canal.\n2. Asigna los roles de soporte.\n3. Abre **Más opciones** para editar el diseño, ver la vista previa y publicar.",inline:false}
).setFooter({text:"ABG • Configuración visual e interactiva · Los cambios se guardan por servidor"}).setTimestamp();}
function settingsPayload(c){return {embeds:[settingsEmbed(c)],files:[new AttachmentBuilder(path.resolve(__dirname,"../../../assets/abg-ticket-config-banner.png"),{name:"abg-ticket-config-banner.png"})]};}
async function showSettings(i){if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas el permiso **Gestionar servidor** para configurar los tickets.",0xED4245));const c=await cfg(i.guild.id);const rows=[
new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:category").setPlaceholder("Seleccionar categoría de tickets").setChannelTypes(ChannelType.GuildCategory)),
new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:logs").setPlaceholder("Seleccionar canal de registros").setChannelTypes(ChannelType.GuildText)),
new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:panel-channel").setPlaceholder("Seleccionar canal donde publicar el panel").setChannelTypes(ChannelType.GuildText)),
new ActionRowBuilder().addComponents(new RoleSelectMenuBuilder().setCustomId("ticketcfg:roles").setPlaceholder("Seleccionar roles de soporte").setMinValues(0).setMaxValues(10)),
new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ticketcfg:action").setPlaceholder("Más opciones de configuración").addOptions([{label:"Editar diseño del embed",value:"design",emoji:"🎨"},{label:"Configurar límite de tickets",value:"limit",emoji:"🔢"},{label:"Vista previa del panel",value:"preview",emoji:"👁️"},{label:"Publicar / actualizar panel",value:"publish",emoji:"📢"},{label:"Activar / desactivar sistema",value:"toggle",emoji:"⚙️"}]))
];const payload={...settingsPayload(c),components:rows,flags:MessageFlags.Ephemeral};if(i.deferred||i.replied)return i.editReply(payload);return i.reply(payload);}
function panelPayload(c){
 const t=c.tickets||{};
 const embed=new EmbedBuilder().setColor(colorOf(t.panelColor)).setTitle(t.panelTitle||"🎫 Centro de soporte ABG").setDescription(t.panelDescription||"¿Necesitas ayuda? Abre un ticket privado.").addFields(
  {name:"🔒 Atención privada",value:"Solo tú y el equipo de soporte podrán ver tu conversación.",inline:true},
  {name:"⚡ Atención organizada",value:"Nuestro equipo revisará tu solicitud lo antes posible.",inline:true},
  {name:"🛡️ Privado y seguro",value:"Tu conversación solo será visible para ti y el equipo autorizado.",inline:true},
  {name:"💬 Atención personalizada",value:"Describe tu consulta y nuestro equipo te ayudará.",inline:true}
 ).setImage("attachment://abg-support-banner.png").setFooter({text:"ABG • Centro oficial de soporte · No compartas contraseñas"}).setTimestamp();
 const button=new ButtonBuilder().setCustomId("ticket:open").setLabel((t.buttonLabel||"Abrir ticket").slice(0,80)).setStyle(ButtonStyle.Success);
 try{button.setEmoji(t.buttonEmoji||"🎟️");}catch{button.setEmoji("🎟️");}
 return {embeds:[embed],components:[new ActionRowBuilder().addComponents(button)],files:[new AttachmentBuilder(path.resolve(__dirname,"../../../assets/abg-support-banner.png"),{name:"abg-support-banner.png"})]};
}
async function publishOrUpdatePanel(guild,c,target){
 const t=c.tickets||{};
 if(t.panelMessageId&&t.panelChannelId===target.id){
  const old=await target.messages.fetch(t.panelMessageId).catch(()=>null);
  if(old){await old.edit(panelPayload(c));return old;}
 }
 const message=await target.send(panelPayload(c));t.panelChannelId=target.id;t.panelMessageId=message.id;await c.save();return message;
}

async function cfg(guildId){return (await GuildConfig.findOne({guildId}))||await GuildConfig.create({guildId});}
function ticketControls(){return [
 new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:claim").setLabel("Reclamar").setEmoji("🙋").setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId("ticket:add").setLabel("Añadir usuario").setEmoji("➕").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticket:transcript").setLabel("Transcripción").setEmoji("📄").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticket:close").setLabel("Cerrar ticket").setEmoji("🔒").setStyle(ButtonStyle.Danger)),
 new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId("ticket:priority-select").setPlaceholder("Cambiar prioridad (solo soporte)").addOptions([{label:"Baja",value:"low",emoji:"🟢"},{label:"Normal",value:"normal",emoji:"🔵"},{label:"Alta",value:"high",emoji:"🟠"},{label:"Urgente",value:"urgent",emoji:"🔴"}]))
 ];}
function isSupport(member,c){return member.permissions.has(PermissionFlagsBits.Administrator)||member.permissions.has(PermissionFlagsBits.ManageChannels)||(c.tickets?.supportRoleIds||[]).some(id=>member.roles.cache.has(id));}

async function showPanelManager(i){
 if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas **Gestionar servidor** para administrar el panel de soporte.",0xED4245));
 const c=await cfg(i.guild.id);const t=c.tickets||{};
 const embed=new EmbedBuilder().setColor(colorOf(t.panelColor)).setTitle("🎫 ABG · Publicador de soporte").setDescription("Diseña, revisa y publica el panel que verá tu comunidad. Todos los cambios se guardan en este servidor.").addFields(
 {name:"Estado del sistema",value:t.enabled?"🟢 **Activo**":"🔴 **Desactivado**",inline:true},
 {name:"Destino",value:t.panelChannelId?`<#${t.panelChannelId}>`:"Canal actual",inline:true},
 {name:"Categoría",value:t.categoryId?`<#${t.categoryId}>`:"⚠️ Sin configurar",inline:true},
 {name:"Vista del panel",value:`**${t.panelTitle||"🎫 Centro de soporte ABG"}**\n${t.panelDescription||"¿Necesitas ayuda? Abre un ticket privado."}`.slice(0,1024),inline:false},
 {name:"Personalización",value:`Color: \`${t.panelColor||"#5865F2"}\` · Botón: ${t.buttonEmoji||"🎟️"} ${t.buttonLabel||"Abrir ticket"}`,inline:false}
 ).setImage("attachment://abg-ticket-config-banner.png").setFooter({text:"ABG • Publicación interactiva de tickets"}).setTimestamp();
 const rows=[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticketcfg:manager-preview").setLabel("Vista previa").setEmoji("👁️").setStyle(ButtonStyle.Secondary),new ButtonBuilder().setCustomId("ticketcfg:manager-publish").setLabel("Publicar / actualizar").setEmoji("📢").setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId("ticketcfg:manager-config").setLabel("Configurar diseño").setEmoji("🎨").setStyle(ButtonStyle.Primary)),new ActionRowBuilder().addComponents(new ChannelSelectMenuBuilder().setCustomId("ticketcfg:panel-channel").setPlaceholder("Elegir canal donde publicar").setChannelTypes(ChannelType.GuildText))];
 const payload={embeds:[embed],files:[new AttachmentBuilder(path.resolve(__dirname,"../../../assets/abg-ticket-config-banner.png"),{name:"abg-ticket-config-banner.png"})],components:rows,flags:MessageFlags.Ephemeral};
 if(i.deferred||i.replied)return i.editReply(payload);return i.reply(payload);
}

async function publishPanel(i){const c=await cfg(i.guild.id);if(!c.tickets?.enabled||!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Configuración pendiente","Primero configura el sistema desde `/ticket-config`.",0xFEE75C));const target=c.tickets.panelChannelId?await i.guild.channels.fetch(c.tickets.panelChannelId).catch(()=>null):i.channel;if(!target?.isTextBased())return i.reply(ephemeralEmbed("❌ Canal no disponible","Selecciona un canal de texto válido en `/ticket-config`.",0xED4245));const msg=await publishOrUpdatePanel(i.guild,c,target);return i.reply(ephemeralEmbed("📢 Panel actualizado",`El panel de soporte está publicado en ${target}.`,0x57F287));}
async function configure(i){const c=await cfg(i.guild.id);const category=i.options.getChannel("categoria");const logs=i.options.getChannel("registros");const role=i.options.getRole("rol-soporte");const limit=i.options.getInteger("limite");if(category)c.tickets.categoryId=category.id;if(logs)c.tickets.logChannelId=logs.id;if(role&&!c.tickets.supportRoleIds.includes(role.id))c.tickets.supportRoleIds.push(role.id);if(limit)c.tickets.maxOpenPerUser=limit;c.tickets.enabled=Boolean(c.tickets.categoryId);await c.save();return i.reply(ephemeralEmbed("✅ Configuración guardada",`**Categoría:** ${c.tickets.categoryId?`<#${c.tickets.categoryId}>`:"No configurada"}\n**Registros:** ${c.tickets.logChannelId?`<#${c.tickets.logChannelId}>`:"No configurado"}\n**Roles de soporte:** ${c.tickets.supportRoleIds.length}\n**Tickets abiertos por usuario:** ${c.tickets.maxOpenPerUser}`,0x57F287));}
async function openTicket(i){const c=await cfg(i.guild.id);if(!c.tickets?.enabled||!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Sistema no configurado","El equipo administrativo debe completar la configuración de tickets.",0xFEE75C));const existing=await Ticket.countDocuments({guildId:i.guild.id,openerId:i.user.id,status:"open"});if(existing>=c.tickets.maxOpenPerUser)return i.reply(ephemeralEmbed("🎫 Límite alcanzado",`Ya tienes **${existing}** ticket(s) abierto(s). Cierra uno antes de abrir otro.`,0xFEE75C));await i.showModal(new ModalBuilder().setCustomId("ticket:open-modal").setTitle("Abrir ticket").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("subject").setLabel("¿En qué podemos ayudarte?").setStyle(TextInputStyle.Paragraph).setMaxLength(500).setRequired(true))));}
async function createTicket(i){const c=await cfg(i.guild.id);const subject=i.fields.getTextInputValue("subject");const perms=[{id:i.guild.id,deny:[PermissionFlagsBits.ViewChannel]},{id:i.user.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]}];for(const id of c.tickets.supportRoleIds)perms.push({id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.ReadMessageHistory,PermissionFlagsBits.AttachFiles]});const channel=await i.guild.channels.create({name:`ticket-${i.user.username}`.toLowerCase().replace(/[^a-z0-9-]/g,"-").slice(0,90),type:ChannelType.GuildText,parent:c.tickets.categoryId,permissionOverwrites:perms,topic:`ABG ticket | usuario:${i.user.id}`});await Ticket.create({guildId:i.guild.id,channelId:channel.id,openerId:i.user.id,subject});const embed=ticketEmbed("🎫 Solicitud de soporte",`Hola ${i.user}, gracias por contactar con soporte.\n\n**Motivo:**\n${subject}`).setColor(colorOf(c.tickets.panelColor)).addFields({name:"Estado",value:"🟢 Abierto",inline:true},{name:"Solicitante",value:`${i.user}`,inline:true}).setImage("attachment://abg-support-banner.png").setFooter({text:"ABG • Soporte · Mantén el respeto y no compartas contraseñas"}).setTimestamp();await channel.send({content:`${i.user} ${c.tickets.supportRoleIds.map(id=>`<@&${id}>`).join(" ")}`,embeds:[embed],files:[new AttachmentBuilder(path.resolve(__dirname,"../../../assets/abg-support-banner.png"),{name:"abg-support-banner.png"})],components:ticketControls(),allowedMentions:{users:[i.user.id],roles:c.tickets.supportRoleIds}});return i.reply(ephemeralEmbed("✅ Ticket creado",`Tu canal privado está listo: ${channel}`,0x57F287));}
async function closeTicketPrompt(i,t){
 const embed=ticketEmbed("🔒 ¿Cerrar este ticket?","Confirma si deseas finalizar la solicitud. Se generará una transcripción y se enviará al canal de registros configurado.",0xED4245).addFields({name:"Solicitante",value:`<@${t.openerId}>`,inline:true},{name:"Prioridad",value:({low:"🟢 Baja",normal:"🔵 Normal",high:"🟠 Alta",urgent:"🔴 Urgente"})[t.priority]||"🔵 Normal",inline:true});
 const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId("ticket:close-confirm").setLabel("Confirmar cierre").setEmoji("🔒").setStyle(ButtonStyle.Danger),new ButtonBuilder().setCustomId("ticket:close-cancel").setLabel("Volver al ticket").setEmoji("↩️").setStyle(ButtonStyle.Secondary));
 return i.reply({embeds:[embed],components:[row],flags:MessageFlags.Ephemeral});
}
async function finishTicket(i,t,c){
 await i.deferReply({flags:MessageFlags.Ephemeral});t.status="closed";t.closedAt=new Date();t.closeReason="Cerrado por "+i.user.tag;await t.save();
 const transcript=await buildTranscript(i.channel);
 const logEmbed=new EmbedBuilder().setColor(0xED4245).setTitle("🔒 Ticket cerrado · ABG").setDescription("La solicitud fue finalizada y archivada.").addFields({name:"Canal",value:`${i.channel.name} (${i.channel.id})`,inline:true},{name:"Solicitante",value:`<@${t.openerId}>`,inline:true},{name:"Cerrado por",value:`${i.user}`,inline:true},{name:"Prioridad",value:({low:"Baja",normal:"Normal",high:"Alta",urgent:"Urgente"})[t.priority]||"Normal",inline:true},{name:"Motivo original",value:String(t.subject||"Sin motivo").slice(0,1024)}).setFooter({text:"ABG • Archivo de soporte"}).setTimestamp();
 if(c.tickets.logChannelId){const log=i.guild.channels.cache.get(c.tickets.logChannelId)||await i.guild.channels.fetch(c.tickets.logChannelId).catch(()=>null);if(log?.isTextBased())await log.send({embeds:[logEmbed],files:[transcript]}).catch(e=>console.error("[Tickets] Error al guardar transcripción:",e.message));}
 await i.channel.send({embeds:[ticketEmbed("🔒 Ticket cerrado",`Solicitud cerrada por ${i.user}. La transcripción ${c.tickets.logChannelId?"se envió al canal de registros":"está disponible para el equipo"}. Este canal se eliminará en 10 segundos.`,0xED4245)]}).catch(()=>{});
 await i.editReply(ephemeralEmbed("✅ Ticket finalizado","El ticket se cerró correctamente y se procesó su transcripción.",0x57F287));
 setTimeout(()=>i.channel.delete("Ticket cerrado").catch(()=>{}),10000);
}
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
 return new AttachmentBuilder(Buffer.from(lines.join("\n")||"Sin mensajes","utf8"),{name:`ticket-${channel.id}.txt`});
}
async function handleSettings(i,action){
 if(!canManage(i))return i.reply(ephemeralEmbed("⛔ Acceso denegado","Necesitas **Gestionar servidor**.",0xED4245));
 const c=await cfg(i.guild.id);c.tickets=c.tickets||{};
 if(action==="category"){c.tickets.categoryId=i.values[0];c.tickets.enabled=true;await c.save();return i.update({...settingsPayload(c),components:i.message.components});}
 if(action==="logs"){c.tickets.logChannelId=i.values[0];await c.save();return i.update({...settingsPayload(c),components:i.message.components});}
 if(action==="panel-channel"){c.tickets.panelChannelId=i.values[0];await c.save();return i.update({...settingsPayload(c),components:i.message.components});}
 if(action==="roles"){c.tickets.supportRoleIds=i.values;await c.save();return i.update({...settingsPayload(c),components:i.message.components});}
 if(action==="manager-preview"){return i.reply({...panelPayload(c),flags:MessageFlags.Ephemeral});}
 if(action==="manager-publish"){if(!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Falta la categoría","Selecciona primero la categoría de tickets desde `/ticket-config`.",0xFEE75C));const target=c.tickets.panelChannelId?await i.guild.channels.fetch(c.tickets.panelChannelId).catch(()=>null):i.channel;if(!target?.isTextBased())return i.reply(ephemeralEmbed("❌ Canal no disponible","Selecciona un canal de texto válido.",0xED4245));await publishOrUpdatePanel(i.guild,c,target);return i.reply(ephemeralEmbed("🚀 Panel publicado",`El panel ABG está publicado o actualizado en ${target}.`,0x57F287));}
 if(action==="manager-config"){return showSettings(i);}
 if(action==="action"){
  const choice=i.values[0];
  if(choice==="toggle"){c.tickets.enabled=!c.tickets.enabled;await c.save();return i.update({...settingsPayload(c),components:i.message.components});}
  if(choice==="preview"){return i.reply({...panelPayload(c),flags:MessageFlags.Ephemeral});}
  if(choice==="publish"){if(!c.tickets.categoryId)return i.reply(ephemeralEmbed("⚠️ Falta la categoría","Selecciona primero la categoría donde se crearán los tickets.",0xFEE75C));const target=c.tickets.panelChannelId?await i.guild.channels.fetch(c.tickets.panelChannelId).catch(()=>null):i.channel;if(!target?.isTextBased())return i.reply(ephemeralEmbed("❌ Canal no disponible","Selecciona un canal de texto válido para el panel.",0xED4245));await publishOrUpdatePanel(i.guild,c,target);return i.reply(ephemeralEmbed("📢 Panel actualizado",`El panel de tickets se publicó o actualizó en ${target}.`,0x57F287));}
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
async function handleComponent(i){if(i.customId.startsWith("ticketcfg:")){const [,action]=i.customId.split(":");if(i.isModalSubmit())return handleSettingsModal(i,action.replace("-modal",""));return handleSettings(i,action);}const action=i.customId.split(":")[1];if(action==="open")return openTicket(i);if(action==="open-modal")return createTicket(i);const t=await Ticket.findOne({channelId:i.channelId,guildId:i.guildId,status:"open"});if(!t)return i.reply(ephemeralEmbed("🎫 Ticket no disponible","Este ticket ya está cerrado o no existe.",0xED4245));const c=await cfg(i.guildId);const support=isSupport(i.member,c);
if(action==="close-cancel")return i.update({embeds:[ticketEmbed("↩️ Cierre cancelado","El ticket continúa abierto.",0x57F287)],components:[]});
if(action==="close-confirm"){if(!support&&i.user.id!==t.openerId)return i.reply(ephemeralEmbed("⛔ Sin permisos","No puedes cerrar este ticket.",0xED4245));return finishTicket(i,t,c);}
if(action==="priority-select"){if(!support)return i.reply(ephemeralEmbed("⛔ Acción restringida","Solo el equipo de soporte puede cambiar la prioridad.",0xED4245));t.priority=i.values[0];await t.save();const labels={low:"🟢 Baja",normal:"🔵 Normal",high:"🟠 Alta",urgent:"🔴 Urgente"};return i.reply(ephemeralEmbed("⚡ Prioridad actualizada",`La prioridad del ticket ahora es **${labels[t.priority]}**.`,0x57F287));}
if(action==="claim"){if(!support)return i.reply(ephemeralEmbed("⛔ Acción restringida","Solo el equipo de soporte puede reclamar tickets.",0xED4245));if(t.claimedBy&&t.claimedBy!==i.user.id)return i.reply(ephemeralEmbed("🙋 Ticket ya asignado",`Este ticket ya fue reclamado por <@${t.claimedBy}>.`,0xFEE75C));t.claimedBy=i.user.id;await t.save();return i.reply({embeds:[ticketEmbed("🙋 Ticket asignado",`${i.user} se ha hecho cargo de esta solicitud.`)],allowedMentions:{users:[i.user.id]}});}
if(action==="add"){if(!support&&i.user.id!==t.openerId)return i.reply(ephemeralEmbed("⛔ Sin permisos","No tienes permiso para añadir usuarios.",0xED4245));return i.showModal(new ModalBuilder().setCustomId("ticket:add-modal").setTitle("Añadir usuario").addComponents(new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId("userId").setLabel("ID del usuario de Discord").setPlaceholder("123456789012345678").setStyle(TextInputStyle.Short).setRequired(true))));}
if(action==="add-modal"){const id=i.fields.getTextInputValue("userId").trim().replace(/[<@!>]/g,"");const member=await i.guild.members.fetch(id).catch(()=>null);if(!member)return i.reply(ephemeralEmbed("❌ Usuario no encontrado","No encontré ese usuario en este servidor.",0xED4245));await i.channel.permissionOverwrites.edit(member.id,{ViewChannel:true,SendMessages:true,ReadMessageHistory:true,AttachFiles:true});return i.reply({embeds:[ticketEmbed("➕ Usuario añadido",`${member} ya puede participar en este ticket.`)],allowedMentions:{users:[member.id]}});}
if(action==="transcript"){if(!support&&i.user.id!==t.openerId)return i.reply(ephemeralEmbed("⛔ Sin permisos","No tienes permiso para generar la transcripción.",0xED4245));await i.deferReply({flags:MessageFlags.Ephemeral});let msgs=[];let before;for(let page=0;page<10;page++){const batch=await i.channel.messages.fetch({limit:100,before});if(!batch.size)break;msgs.push(...batch.values());before=batch.last().id;if(batch.size<100)break;}msgs=msgs.sort((a,b)=>a.createdTimestamp-b.createdTimestamp);const lines=msgs.map(m=>`[${new Date(m.createdTimestamp).toISOString()}] ${m.author.tag}: ${m.content||"[sin texto]"}${m.attachments.size?" | Archivos: "+[...m.attachments.values()].map(a=>a.url).join(", "):""}`);const file=new AttachmentBuilder(Buffer.from(lines.join("\n")||"Sin mensajes","utf8"),{name:`transcripcion-${i.channelId}.txt`});return i.editReply({embeds:[ticketEmbed("📄 Transcripción generada","Se adjunta el historial del ticket (hasta 1.000 mensajes).",0x57F287)],files:[file]});}
if(action==="close"){if(!support&&i.user.id!==t.openerId)return i.reply(ephemeralEmbed("⛔ Sin permisos","Solo el solicitante o soporte puede cerrar este ticket.",0xED4245));return closeTicketPrompt(i,t);}
}
module.exports={publishPanel,configure,showSettings,showPanelManager,handleComponent};
