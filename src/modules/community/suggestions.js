const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const Suggestion=require("../../models/Suggestion");
const GuildConfig=require("../../models/GuildConfig");
const COLORS={pending:0xF1C40F,approved:0x2ECC71,rejected:0xE74C3C,implemented:0x3498DB};
const LABELS={pending:"Pendiente",approved:"Aprobada",rejected:"Rechazada",implemented:"Implementada"};
function makeEmbed(doc){
 const e=new EmbedBuilder().setColor(COLORS[doc.status]||COLORS.pending)
  .setTitle(`💡 Sugerencia #${String(doc._id).slice(-6)}`)
  .setDescription(doc.content)
  .addFields(
   {name:"Estado",value:LABELS[doc.status]||doc.status,inline:true},
   {name:"Autor",value:`<@${doc.authorId}>`,inline:true},
   {name:"Votos",value:`👍 ${doc.upvotes.length}  ·  👎 ${doc.downvotes.length}`,inline:true}
  ).setFooter({text:"ABG • Sistema de sugerencias"}).setTimestamp(doc.createdAt||new Date());
 if(doc.reviewReason)e.addFields({name:"Respuesta del equipo",value:doc.reviewReason.slice(0,1024)});
 return e;
}
function makeRows(doc){
 const disabled=doc.status!=="pending";
 return [new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`suggest:up:${doc.id}`).setLabel(`👍 ${doc.upvotes.length}`).setStyle(ButtonStyle.Success).setDisabled(disabled),
  new ButtonBuilder().setCustomId(`suggest:down:${doc.id}`).setLabel(`👎 ${doc.downvotes.length}`).setStyle(ButtonStyle.Danger).setDisabled(disabled)
 )];
}
async function refreshMessage(doc,client){
 const channel=await client.channels.fetch(doc.channelId).catch(()=>null);
 if(!channel?.isTextBased())return;
 const message=await channel.messages.fetch(doc.messageId).catch(()=>null);
 if(message)await message.edit({embeds:[makeEmbed(doc)],components:makeRows(doc)}).catch(()=>{});
}
async function submitSuggestion(i,content){
 const cfg=await GuildConfig.findOne({guildId:i.guildId}).lean();
 if(!cfg?.suggestions?.enabled||!cfg.suggestions.channelId)return i.reply({content:"El sistema de sugerencias aún no está configurado. Pide a un administrador que use `/sugerencias configurar`.",flags:MessageFlags.Ephemeral});
 const channel=await i.guild.channels.fetch(cfg.suggestions.channelId).catch(()=>null);
 if(!channel?.isTextBased())return i.reply({content:"El canal de sugerencias configurado ya no está disponible. Avísale a un administrador.",flags:MessageFlags.Ephemeral});
 await i.deferReply({flags:MessageFlags.Ephemeral});
 const doc=await Suggestion.create({guildId:i.guildId,channelId:channel.id,messageId:`pending-${i.id}`,authorId:i.user.id,content:content.trim()});
 const msg=await channel.send({embeds:[makeEmbed(doc)],components:makeRows(doc),allowedMentions:{parse:[]}});
 doc.messageId=msg.id;await doc.save();
 await i.editReply({content:`✅ Tu sugerencia fue publicada en ${channel}. ID: \`${String(doc._id).slice(-6)}\``});
}
async function handleVote(i,direction,id){
 const doc=await Suggestion.findOne({_id:id,guildId:i.guildId});
 if(!doc)return i.reply({content:"No encontré esa sugerencia.",flags:MessageFlags.Ephemeral});
 if(doc.status!=="pending")return i.reply({content:"Esta sugerencia ya fue revisada y no admite más votos.",flags:MessageFlags.Ephemeral});
 const uid=i.user.id;
 doc.upvotes=doc.upvotes.filter(x=>x!==uid);doc.downvotes=doc.downvotes.filter(x=>x!==uid);
 if(direction==="up")doc.upvotes.push(uid);else doc.downvotes.push(uid);
 await doc.save();
 await i.update({embeds:[makeEmbed(doc)],components:makeRows(doc)});
}
async function handleComponent(i){
 const [ns,action,id]=i.customId.split(":");
 if(ns!=="suggest")return;
 return handleVote(i,action,id);
}
module.exports={submitSuggestion,handleComponent,makeEmbed,makeRows,refreshMessage,LABELS};
