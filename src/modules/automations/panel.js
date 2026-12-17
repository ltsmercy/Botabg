const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,StringSelectMenuBuilder,ModalBuilder,TextInputBuilder,TextInputStyle,MessageFlags,PermissionFlagsBits}=require('discord.js');
const AutomationRule=require('../../models/AutomationRule');
const COLOR=0x5865F2;
function allowed(i){return i.guild&&i.memberPermissions?.has(PermissionFlagsBits.ManageGuild);}
async function render(i){
 const rules=await AutomationRule.find({guildId:i.guildId}).sort({createdAt:-1}).limit(25).lean();
 const active=rules.filter(x=>x.enabled).length;
 const embed=new EmbedBuilder().setColor(COLOR).setTitle('⚙️ ABG · Centro de automatizaciones')
 .setDescription(`Configura respuestas automáticas para los mensajes de tu comunidad.\n\n**Reglas:** ${rules.length}/50 · **Activas:** ${active}\n\n${rules.length?rules.map(r=>`${r.enabled?'🟢':'⚪'} **${r.name}** · ${r.matchType}\nDisparador: \`${r.trigger.replace(/`/g,"'")}\` · ${r.cooldownSeconds}s${r.channelId?` · <#${r.channelId}>`:''}`).join('\n\n').slice(0,3500):'No hay reglas todavía. Crea la primera desde este panel.'}`)
 .addFields({name:'Variables disponibles',value:'`{user}` · `{username}` · `{server}` · `{channel}` · `{memberCount}`'})
 .setFooter({text:'ABG · Configuración independiente por servidor'});
 const rows=[new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('autopanel:create').setLabel('Crear regla').setEmoji('➕').setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId('autopanel:refresh').setLabel('Actualizar').setEmoji('🔄').setStyle(ButtonStyle.Secondary))];
 if(rules.length)rows.push(new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId('autopanel:select').setPlaceholder('Selecciona una regla…').addOptions(rules.map(r=>({label:r.name.slice(0,100),description:`${r.enabled?'Activa':'Inactiva'} · ${r.trigger}`.slice(0,100),value:r.name,emoji:r.enabled?'🟢':'⚪'})))));
 return {embeds:[embed],components:rows};
}
async function show(i){
 if(!allowed(i))return i.reply({content:'Necesitas Administrar servidor para gestionar automatizaciones.',flags:MessageFlags.Ephemeral});
 return i.reply({...await render(i),flags:MessageFlags.Ephemeral});
}
async function handle(i,action,rest=[]){
 if(!allowed(i))return i.reply({content:'Necesitas Administrar servidor.',flags:MessageFlags.Ephemeral});
 if(action==='refresh')return i.update(await render(i));
 if(action==='create'){
  const modal=new ModalBuilder().setCustomId('autopanel:create-modal').setTitle('Crear automatización');
  const fields=[
   new TextInputBuilder().setCustomId('name').setLabel('Nombre único').setStyle(TextInputStyle.Short).setMaxLength(32).setRequired(true),
   new TextInputBuilder().setCustomId('trigger').setLabel('Texto que activa la regla').setStyle(TextInputStyle.Short).setMaxLength(100).setRequired(true),
   new TextInputBuilder().setCustomId('response').setLabel('Respuesta (embed: al inicio para embed)').setStyle(TextInputStyle.Paragraph).setMaxLength(1800).setRequired(true),
   new TextInputBuilder().setCustomId('cooldown').setLabel('Cooldown en segundos (0-3600)').setStyle(TextInputStyle.Short).setMaxLength(4).setRequired(false).setValue('10')
  ];
  modal.addComponents(...fields.map(x=>new ActionRowBuilder().addComponents(x)));
  return i.showModal(modal);
 }
 if(action==='select'){
  const name=i.values[0],rule=await AutomationRule.findOne({guildId:i.guildId,name});
  if(!rule)return i.reply({content:'La regla ya no existe.',flags:MessageFlags.Ephemeral});
  const embed=new EmbedBuilder().setColor(COLOR).setTitle(`⚙️ Regla · ${rule.name}`)
   .setDescription(`**Estado:** ${rule.enabled?'🟢 Activa':'⚪ Inactiva'}\n**Disparador:** \`${rule.trigger}\`\n**Coincidencia:** ${rule.matchType}\n**Cooldown:** ${rule.cooldownSeconds}s\n**Canal:** ${rule.channelId?`<#${rule.channelId}>`:'Todos los canales'}\n\n**Respuesta:**\n${rule.response.slice(0,1500)}`);
  const row=new ActionRowBuilder().addComponents(
   new ButtonBuilder().setCustomId(`autopanel:toggle:${name}`).setLabel(rule.enabled?'Desactivar':'Activar').setStyle(rule.enabled?ButtonStyle.Danger:ButtonStyle.Success),
   new ButtonBuilder().setCustomId(`autopanel:delete:${name}`).setLabel('Eliminar').setStyle(ButtonStyle.Danger),
   new ButtonBuilder().setCustomId('autopanel:refresh').setLabel('Volver').setStyle(ButtonStyle.Secondary));
  return i.reply({embeds:[embed],components:[row],flags:MessageFlags.Ephemeral});
 }
 const name=rest.join(':');
 if(action==='toggle'){
  const rule=await AutomationRule.findOne({guildId:i.guildId,name});
  if(!rule)return i.reply({content:'La regla ya no existe.',flags:MessageFlags.Ephemeral});
  rule.enabled=!rule.enabled;await rule.save();return i.update(await render(i));
 }
 if(action==='delete'){
  await AutomationRule.findOneAndDelete({guildId:i.guildId,name});return i.update(await render(i));
 }
 if(action==='create-modal'&&i.isModalSubmit()){
  const slug=v=>String(v||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]/g,'-').replace(/-+/g,'-').replace(/^[-_]+|[-_]+$/g,'').slice(0,32);
  const name=slug(i.fields.getTextInputValue('name')),trigger=i.fields.getTextInputValue('trigger').trim(),response=i.fields.getTextInputValue('response').trim(),raw=i.fields.getTextInputValue('cooldown').trim(),cooldown=raw===''?10:Number(raw);
  if(!name||trigger.length<2||!response||!Number.isInteger(cooldown)||cooldown<0||cooldown>3600)return i.reply({content:'Revisa los datos: disparador mínimo 2 caracteres y cooldown entero entre 0 y 3600.',flags:MessageFlags.Ephemeral});
  if(await AutomationRule.countDocuments({guildId:i.guildId})>=50)return i.reply({content:'Este servidor alcanzó el máximo de 50 reglas.',flags:MessageFlags.Ephemeral});
  try{await AutomationRule.create({guildId:i.guildId,name,trigger,response,cooldownSeconds:cooldown,createdBy:i.user.id});}
  catch(e){if(e.code===11000)return i.reply({content:'Ya existe una regla con ese nombre.',flags:MessageFlags.Ephemeral});throw e;}
  return i.reply({...await render(i),flags:MessageFlags.Ephemeral});
 }
}
module.exports={show,handle};
