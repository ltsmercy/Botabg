const {ChannelType,PermissionFlagsBits,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ModalBuilder,TextInputBuilder,TextInputStyle,MessageFlags}=require("discord.js");
const Config=require("../../models/TempVoiceConfig");
const Temp=require("../../models/TempVoiceChannel");
async function onVoiceStateUpdate(oldState,newState){
 const member=newState.member;if(!member||member.user.bot)return;
 if(newState.channelId&&newState.channelId!==oldState.channelId){
  const cfg=await Config.findOne({guildId:newState.guild.id,enabled:true}).lean();
  if(cfg&&newState.channelId===cfg.triggerChannelId){
   const category=cfg.categoryId?await newState.guild.channels.fetch(cfg.categoryId).catch(()=>null):null;
   const name=(cfg.nameTemplate||"🔊・{username}").replaceAll("{username}",member.user.username).slice(0,100);
   const channel=await newState.guild.channels.create({name,type:ChannelType.GuildVoice,parent:category?.type===ChannelType.GuildCategory?category.id:undefined,userLimit:cfg.userLimit||0,permissionOverwrites:[
    {id:newState.guild.roles.everyone.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.Connect]},
    {id:member.id,allow:[PermissionFlagsBits.ViewChannel,PermissionFlagsBits.Connect,PermissionFlagsBits.ManageChannels,PermissionFlagsBits.MoveMembers]}
   ]});
   await Temp.create({guildId:newState.guild.id,channelId:channel.id,ownerId:member.id});
   await member.voice.setChannel(channel).catch(async()=>{await channel.delete().catch(()=>{});await Temp.deleteOne({channelId:channel.id});});
  }
 }
 if(oldState.channelId){
  const record=await Temp.findOne({channelId:oldState.channelId});
  if(record){
   const channel=await oldState.guild.channels.fetch(oldState.channelId).catch(()=>null);
   if(!channel||channel.members.size===0){if(channel)await channel.delete().catch(()=>{});await Temp.deleteOne({channelId:oldState.channelId});}
  }
 }
}
function registerTempVoice(client){client.on("voiceStateUpdate",(a,b)=>onVoiceStateUpdate(a,b).catch(e=>console.error("[TempVoice]",e)));}
async function controlPanel(i){
 const member=await i.guild.members.fetch(i.user.id);
 const room=await Temp.findOne({guildId:i.guild.id,ownerId:i.user.id,channelId:member.voice?.channelId});
 if(!room)return i.reply({content:"Debes estar dentro de tu propio canal temporal para controlarlo.",flags:MessageFlags.Ephemeral});
 const e=new EmbedBuilder().setColor(0x5865F2).setTitle("🎛️ Control de tu canal").setDescription("Administra tu sala temporal. Solo el propietario puede usar estos controles.");
 const row=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`tempvoice:lock:${room.channelId}`).setLabel("Bloquear").setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`tempvoice:unlock:${room.channelId}`).setLabel("Desbloquear").setStyle(ButtonStyle.Success),
  new ButtonBuilder().setCustomId(`tempvoice:limit:${room.channelId}`).setLabel("Límite").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId(`tempvoice:rename:${room.channelId}`).setLabel("Renombrar").setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId(`tempvoice:delete:${room.channelId}`).setLabel("Eliminar").setStyle(ButtonStyle.Danger)
 );
 return i.reply({embeds:[e],components:[row],flags:MessageFlags.Ephemeral});
}
async function handleComponent(i,action,channelId){
 const room=await Temp.findOne({guildId:i.guild?.id,channelId});
 if(!room)return i.reply({content:"Este canal temporal ya no existe.",flags:MessageFlags.Ephemeral});
 if(room.ownerId!==i.user.id)return i.reply({content:"Solo el propietario del canal puede usar estos controles.",flags:MessageFlags.Ephemeral});
 const channel=await i.guild.channels.fetch(channelId).catch(()=>null);
 if(!channel)return i.reply({content:"No se encontró el canal.",flags:MessageFlags.Ephemeral});
 if(action==="lock"||action==="unlock"){
  const locked=action==="lock";
  await channel.permissionOverwrites.edit(i.guild.roles.everyone,{Connect:!locked});
  room.locked=locked;await room.save();
  return i.reply({content:locked?"🔒 Canal bloqueado.":"🔓 Canal desbloqueado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="delete"){
  await channel.delete().catch(()=>null);await Temp.deleteOne({channelId});
  return i.reply({content:"🗑️ Canal eliminado.",flags:MessageFlags.Ephemeral});
 }
 if(action==="limit"||action==="rename"){
  const modal=new ModalBuilder().setCustomId(`tempvoice:save:${action}:${channelId}`).setTitle(action==="limit"?"Cambiar límite":"Renombrar canal");
  const input=new TextInputBuilder().setCustomId("value").setLabel(action==="limit"?"Límite (0-99, 0 = ilimitado)":"Nuevo nombre").setStyle(TextInputStyle.Short).setRequired(true).setMaxLength(action==="limit"?2:100);
  modal.addComponents(new ActionRowBuilder().addComponents(input));return i.showModal(modal);
 }
}
async function handleModal(i,action,channelId){
 const room=await Temp.findOne({guildId:i.guild?.id,channelId});
 if(!room||room.ownerId!==i.user.id)return i.reply({content:"No tienes control sobre este canal.",flags:MessageFlags.Ephemeral});
 const channel=await i.guild.channels.fetch(channelId).catch(()=>null);if(!channel)return i.reply({content:"Canal no encontrado.",flags:MessageFlags.Ephemeral});
 const value=i.fields.getTextInputValue("value").trim();
 if(action==="limit"){const n=Number(value);if(!Number.isInteger(n)||n<0||n>99)return i.reply({content:"El límite debe ser un número entre 0 y 99.",flags:MessageFlags.Ephemeral});await channel.setUserLimit(n);return i.reply({content:`👥 Límite actualizado: ${n===0?"sin límite":n}.`,flags:MessageFlags.Ephemeral});}
 if(!value)return i.reply({content:"El nombre no puede estar vacío.",flags:MessageFlags.Ephemeral});
 await channel.setName(value.slice(0,100));return i.reply({content:"✏️ Nombre actualizado.",flags:MessageFlags.Ephemeral});
}
module.exports={registerTempVoice,controlPanel,handleComponent,handleModal};
