const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const ScheduledMessage=require("../../models/ScheduledMessage");
function nextOccurrence(date,recurrence){
 const next=new Date(date);
 if(recurrence==="daily")next.setTime(next.getTime()+86400000);
 else if(recurrence==="weekly")next.setTime(next.getTime()+7*86400000);
 return next;
}
function panelEmbed(m){
 const status={active:"Activo",paused:"Pausado",cancelled:"Cancelado",completed:"Completado"}[m.status];
 return new EmbedBuilder().setColor(m.status==="active"?0x5865F2:0x95A5A6).setTitle("🗓️ Mensaje programado")
 .setDescription(m.content).addFields(
  {name:"Canal",value:`<#${m.channelId}>`,inline:true},
  {name:"Próxima publicación",value:m.status==="active"?`<t:${Math.floor(new Date(m.nextRunAt).getTime()/1000)}:F>`:"—",inline:true},
  {name:"Repetición",value:m.recurrence==="none"?"Una vez":m.recurrence==="daily"?"Diaria":"Semanal",inline:true},
  {name:"Estado",value:status,inline:true},
  {name:"Publicaciones",value:String(m.sentCount),inline:true}
 ).setFooter({text:`ABG · ID ${m.id}`}).setTimestamp();
}
function panelRows(m){
 const row=new ActionRowBuilder();
 if(m.status==="active")row.addComponents(new ButtonBuilder().setCustomId(`schedule:pause:${m.id}`).setLabel("Pausar").setStyle(ButtonStyle.Secondary));
 if(m.status==="paused")row.addComponents(new ButtonBuilder().setCustomId(`schedule:resume:${m.id}`).setLabel("Reanudar").setStyle(ButtonStyle.Success));
 if(["active","paused"].includes(m.status))row.addComponents(new ButtonBuilder().setCustomId(`schedule:cancel:${m.id}`).setLabel("Eliminar").setStyle(ButtonStyle.Danger));
 return row.components.length?[row]:[];
}
async function deliver(client,m){
 const channel=await client.channels.fetch(m.channelId).catch(()=>null);
 if(!channel?.isTextBased()||!channel.isSendable()){
  console.warn(`[ScheduledMessage] Canal no disponible para ${m.id}`);return;
 }
 try{
  await channel.send({content:m.content,allowedMentions:{parse:[]}});
  m.lastSentAt=new Date();m.sentCount+=1;
  if(m.recurrence==="none")m.status="completed";
  else{
   let next=nextOccurrence(m.nextRunAt,m.recurrence);
   while(next<=new Date())next=nextOccurrence(next,m.recurrence);
   m.nextRunAt=next;
  }
  await m.save();
 }catch(e){console.error(`[ScheduledMessage] Error al publicar ${m.id}:`,e);}
}
function registerScheduledMessages(client){
 let busy=false;
 const tick=async()=>{if(busy)return;busy=true;try{
  const due=await ScheduledMessage.find({status:"active",nextRunAt:{$lte:new Date()}}).sort({nextRunAt:1}).limit(50);
  for(const m of due)await deliver(client,m);
 }catch(e){console.error("[ScheduledMessages]",e);}finally{busy=false;}};
 client.once("clientReady",()=>{tick();setInterval(tick,15000);});
}
async function handleComponent(i,action,id){
 const m=await ScheduledMessage.findById(id);
 if(!m||m.creatorId!==i.user.id)return i.reply({content:"Este mensaje programado no existe o no te pertenece.",flags:MessageFlags.Ephemeral});
 if(!["active","paused"].includes(m.status))return i.reply({content:"Este mensaje ya está finalizado.",flags:MessageFlags.Ephemeral});
 if(action==="pause")m.status="paused";
 else if(action==="resume")m.status="active";
 else if(action==="cancel")m.status="cancelled";
 else return i.reply({content:"Acción no válida.",flags:MessageFlags.Ephemeral});
 await m.save();
 return i.update({embeds:[panelEmbed(m)],components:panelRows(m)});
}
module.exports={registerScheduledMessages,handleComponent,panelEmbed,panelRows};
