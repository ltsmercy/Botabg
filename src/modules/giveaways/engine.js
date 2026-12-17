const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const Giveaway=require("../../models/Giveaway");
const TICK_MS=15000;
function formatEmbed(g){
 const ended=g.status==="ended";
 const endText=ended?`Finalizado <t:${Math.floor(new Date(g.endedAt||Date.now()).getTime()/1000)}:R>`:`Termina <t:${Math.floor(new Date(g.endsAt).getTime()/1000)}:R>`;
 const desc=[`🎁 **Premio:** ${g.prize}`,`🏆 **Ganadores:** ${g.winnersCount}`,`👥 **Participantes:** ${g.participants.length}`,`⏰ ${endText}`];
 if(ended)desc.push(g.winners.length?`🎉 **Ganador(es):** ${g.winners.map(x=>`<@${x}>`).join(", ")}`:"😕 No hubo participantes.");
 return new EmbedBuilder().setColor(ended?0x95A5A6:0xF1C40F).setTitle(ended?"🎊 Sorteo finalizado":"🎉 ¡SORTEO ABIERTO!").setDescription(desc.join("\n")).setFooter({text:`ABG Giveaways · ID ${g.messageId}`}).setTimestamp();
}
function row(g){return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`giveaway:join:${g.messageId}`).setLabel(g.status==="ended"?"Sorteo finalizado":"Participar").setEmoji("🎉").setStyle(ButtonStyle.Success).setDisabled(g.status==="ended"));}
async function refresh(client,g){
 const channel=await client.channels.fetch(g.channelId).catch(()=>null);if(!channel?.isTextBased())return;
 const msg=await channel.messages.fetch(g.messageId).catch(()=>null);if(!msg)return;
 await msg.edit({embeds:[formatEmbed(g)],components:[row(g)]}).catch(()=>{});
}
async function finish(client,g){
 const updated=await Giveaway.findOneAndUpdate({_id:g._id,status:"active"},{$set:{status:"ended",endedAt:new Date()}},{new:true});
 if(!updated)return;
 const pool=[...updated.participants];
 const winners=[];
 while(pool.length&&winners.length<updated.winnersCount){const index=Math.floor(Math.random()*pool.length);winners.push(pool.splice(index,1)[0]);}
 updated.winners=winners;await updated.save();await refresh(client,updated);
 const channel=await client.channels.fetch(updated.channelId).catch(()=>null);
 if(channel?.isTextBased()&&winners.length)await channel.send(`🎉 ¡Felicidades ${winners.map(id=>`<@${id}>`).join(", ")}! Ganaste **${updated.prize}**.`).catch(()=>{});
}
function registerGiveaways(client){
 let running=false;
 const tick=async()=>{if(running)return;running=true;try{const due=await Giveaway.find({status:"active",endsAt:{$lte:new Date()}}).limit(50);for(const g of due)await finish(client,g);}catch(e){console.error("[Giveaways]",e);}finally{running=false;}};
 client.once("clientReady",()=>{tick();setInterval(tick,TICK_MS);});
}
async function joinGiveaway(i,messageId){
 const g=await Giveaway.findOne({messageId});
 if(!g||g.status!=="active"||g.endsAt<=new Date())return i.reply({content:"Este sorteo ya terminó o no existe.",flags:MessageFlags.Ephemeral});
 if(i.user.bot)return i.reply({content:"Los bots no pueden participar.",flags:MessageFlags.Ephemeral});
 const already=g.participants.includes(i.user.id);
 const update=await Giveaway.findOneAndUpdate({messageId,status:"active",endsAt:{$gt:new Date()}},already?{$pull:{participants:i.user.id}}:{$addToSet:{participants:i.user.id}},{new:true});
 if(!update)return i.reply({content:"El sorteo acaba de finalizar.",flags:MessageFlags.Ephemeral});
 await i.reply({content:already?"Has salido del sorteo.":"¡Estás participando! Mucha suerte. Puedes pulsar de nuevo para salir.",flags:MessageFlags.Ephemeral});
 await refresh(i.client,update);
}
module.exports={registerGiveaways,joinGiveaway,finish,formatEmbed,row};
