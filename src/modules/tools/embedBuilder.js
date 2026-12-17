const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelSelectMenuBuilder,ChannelType,PermissionFlagsBits,MessageFlags}=require('discord.js');
const EmbedDraft=require('../../models/EmbedDraft');
function makeEmbed(d){const e=new EmbedBuilder().setColor(d.color||'#5865F2').setDescription(d.description);if(d.title)e.setTitle(d.title);if(d.imageUrl)e.setImage(d.imageUrl);if(d.footer)e.setFooter({text:d.footer});return e;}
function preview(d,id){return {content:'**Vista previa del embed** · El borrador caduca en 30 minutos.',embeds:[makeEmbed(d)],components:[new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`embed:publish:${id}`).setLabel('Publicar').setEmoji('📨').setStyle(ButtonStyle.Success),new ButtonBuilder().setCustomId(`embed:edit:${id}`).setLabel('Editar').setEmoji('✏️').setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId(`embed:discard:${id}`).setLabel('Descartar').setStyle(ButtonStyle.Danger))],flags:MessageFlags.Ephemeral};}
async function handleModal(i,action,id){
 if(!i.guild)return i.reply({content:'Este creador solo funciona dentro de un servidor.',flags:MessageFlags.Ephemeral});
 const data={title:i.fields.getTextInputValue('title').trim(),description:i.fields.getTextInputValue('description').trim(),color:i.fields.getTextInputValue('color').trim()||'#5865F2',imageUrl:i.fields.getTextInputValue('image').trim(),footer:i.fields.getTextInputValue('footer').trim()};
 if(!/^#[0-9a-fA-F]{6}$/.test(data.color))return i.reply({content:'❌ El color debe ser HEX, por ejemplo #5865F2.',flags:MessageFlags.Ephemeral});
 if(data.imageUrl&&!/^https:\/\/\S+$/i.test(data.imageUrl))return i.reply({content:'❌ La imagen debe usar una URL HTTPS.',flags:MessageFlags.Ephemeral});
 let draft;
 if(action==='create')draft=await EmbedDraft.create({...data,guildId:i.guild.id,ownerId:i.user.id,expiresAt:new Date(Date.now()+30*60*1000)});
 else {draft=await EmbedDraft.findOne({_id:id,guildId:i.guild.id,ownerId:i.user.id});if(!draft)return i.reply({content:'Este borrador ya no existe o no te pertenece.',flags:MessageFlags.Ephemeral});Object.assign(draft,data,{expiresAt:new Date(Date.now()+30*60*1000)});await draft.save();}
 return i.reply(preview(draft,draft.id));
}
async function handleComponent(i,action,id){
 if(!i.guild)return i.reply({content:'Acción disponible solo en servidores.',flags:MessageFlags.Ephemeral});
 const draft=await EmbedDraft.findOne({_id:id,guildId:i.guild.id,ownerId:i.user.id});
 if(!draft)return i.reply({content:'⏳ El borrador expiró o no te pertenece. Ejecuta `/embed` para crear otro.',flags:MessageFlags.Ephemeral});
 if(action==='edit')return i.showModal(buildEditor(id,draft));
 if(action==='discard'){await draft.deleteOne();return i.update({content:'🗑️ Borrador descartado.',embeds:[],components:[]});}
 if(action==='publish'){
  const select=new ChannelSelectMenuBuilder().setCustomId(`embed:channel:${id}`).setPlaceholder('Selecciona dónde publicar').addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement);
  return i.reply({content:'Selecciona el canal donde publicar el embed:',components:[new ActionRowBuilder().addComponents(select)],flags:MessageFlags.Ephemeral});
 }
 if(action==='channel'){
  const channel=i.guild.channels.cache.get(i.values[0]);
  if(!channel||!channel.isTextBased()||!channel.permissionsFor(i.guild.members.me).has([PermissionFlagsBits.ViewChannel,PermissionFlagsBits.SendMessages,PermissionFlagsBits.EmbedLinks]))return i.reply({content:'❌ No tengo permisos para publicar en ese canal.',flags:MessageFlags.Ephemeral});
  await channel.send({embeds:[makeEmbed(draft)],allowedMentions:{parse:[]}});await draft.deleteOne();
  return i.update({content:`✅ Embed publicado en ${channel}.`,components:[]});
 }
}
function buildEditor(id,d){const {ModalBuilder,ActionRowBuilder,TextInputBuilder,TextInputStyle}=require('discord.js');const m=new ModalBuilder().setCustomId(`embed:edit:${id}`).setTitle('Editar embed');for(const [key,label,style,required,max,value] of [['title','Título (opcional)',TextInputStyle.Short,false,256,d.title],['description','Descripción del embed',TextInputStyle.Paragraph,true,3500,d.description],['color','Color HEX',TextInputStyle.Short,false,7,d.color],['image','Imagen HTTPS',TextInputStyle.Short,false,500,d.imageUrl],['footer','Pie de página',TextInputStyle.Short,false,2048,d.footer]]){const x=new TextInputBuilder().setCustomId(key).setLabel(label).setStyle(style).setRequired(required).setMaxLength(max);if(value)x.setValue(value);m.addComponents(new ActionRowBuilder().addComponents(x));}return m;}
module.exports={handleModal,handleComponent};
