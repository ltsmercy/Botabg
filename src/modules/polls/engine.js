const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const Poll=require("../../models/Poll");
function tally(p){const counts=p.options.map((_,idx)=>[...p.votes.values()].filter(v=>v===String(idx)).length);return counts;}
function makeEmbed(p){
 const counts=tally(p),total=counts.reduce((a,b)=>a+b,0);
 const lines=p.options.map((o,i)=>`**${i+1}. ${o}** — ${counts[i]} voto${counts[i]===1?"":"s"}${total?` (${Math.round(counts[i]/total*100)}%)`:""}`);
 const end=p.endsAt&&!p.closedAt?`\n⏰ Cierra <t:${Math.floor(new Date(p.endsAt).getTime()/1000)}:R>`:"";
 return new EmbedBuilder().setColor(p.status==="active"?0x5865F2:0x95A5A6).setTitle(`📊 ${p.question}`).setDescription(`${lines.join("\n")}\n\n👥 **Total de votos:** ${total}${end}`).setFooter({text:p.status==="active"?(p.allowChange?"ABG Encuestas · Puedes cambiar tu voto":"ABG Encuestas · Voto único"):"ABG Encuestas · Encuesta cerrada"}).setTimestamp();
}
function makeRows(p){
 const row=new ActionRowBuilder();
 p.options.forEach((o,i)=>row.addComponents(new ButtonBuilder().setCustomId(`poll:vote:${p.messageId}:${i}`).setLabel(`${i+1}. ${o.slice(0,65)}`).setStyle(ButtonStyle.Primary).setDisabled(p.status!=="active")));
 const results=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`poll:results:${p.messageId}`).setLabel("Ver resultados").setEmoji("📊").setStyle(ButtonStyle.Secondary));
 return [row,results];
}
async function refresh(client,p){
 const ch=await client.channels.fetch(p.channelId).catch(()=>null);if(!ch?.isTextBased())return;
 const msg=await ch.messages.fetch(p.messageId).catch(()=>null);if(msg)await msg.edit({embeds:[makeEmbed(p)],components:makeRows(p)}).catch(()=>{});
}
async function vote(i,messageId,index){
 const p=await Poll.findOne({messageId});
 if(!p||p.status!=="active"||(p.endsAt&&p.endsAt<=new Date()))return i.reply({content:"Esta encuesta está cerrada o no existe.",flags:MessageFlags.Ephemeral});
 if(!Number.isInteger(index)||index<0||index>=p.options.length)return i.reply({content:"Opción no válida.",flags:MessageFlags.Ephemeral});
 const previous=p.votes.get(i.user.id);
 if(previous!==undefined&&!p.allowChange)return i.reply({content:"Tu voto ya está registrado y esta encuesta no permite cambiarlo.",flags:MessageFlags.Ephemeral});
 p.votes.set(i.user.id,String(index));await p.save();
 await i.reply({content:`Voto registrado: **${p.options[index]}**.${p.allowChange?" Puedes cambiar tu elección mientras siga abierta.":" Tu voto quedó bloqueado."}`,flags:MessageFlags.Ephemeral});
 await refresh(i.client,p);
}
async function showResults(i,messageId){
 const p=await Poll.findOne({messageId,guildId:i.guildId});
 if(!p)return i.reply({content:"No encontré esa encuesta.",flags:MessageFlags.Ephemeral});
 const counts=tally(p);
 let content=p.options.map((o,n)=>`${n+1}. **${o}:** ${counts[n]} voto(s)`).join("\n")+`\nTotal: **${counts.reduce((a,b)=>a+b,0)}**`;
 if(!p.anonymous){
  const voters=[...p.votes.entries()].slice(0,20);
  const names=await Promise.all(voters.map(async ([userId,value])=>{
   const user=await i.client.users.fetch(userId).catch(()=>null);
   return user?`• ${user.username} → ${p.options[Number(value)]}`:null;
  }));
  const valid=names.filter(Boolean);
  if(valid.length)content+=`\n\n**Votos identificados (máx. 20):**\n${valid.join("\n")}`;
 }
 return i.reply({content,flags:MessageFlags.Ephemeral});
}
async function close(client,p){
 const updated=await Poll.findOneAndUpdate({_id:p._id,status:"active"},{$set:{status:"closed",closedAt:new Date()}},{new:true});
 if(updated)await refresh(client,updated);
 return updated;
}
function registerPolls(client){
 let busy=false;const tick=async()=>{if(busy)return;busy=true;try{const due=await Poll.find({status:"active",endsAt:{$ne:null,$lte:new Date()}}).limit(50);for(const p of due)await close(client,p);}catch(e){console.error("[Polls]",e);}finally{busy=false;}};
 client.once("clientReady",()=>{tick();setInterval(tick,15000);});
}
module.exports={makeEmbed,makeRows,refresh,vote,showResults,close,registerPolls};
