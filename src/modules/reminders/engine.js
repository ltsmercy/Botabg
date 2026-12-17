const {EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const Reminder=require("../../models/Reminder");
function reminderEmbed(r){
 return new EmbedBuilder().setColor(r.status==="active"?0x5865F2:0x95A5A6).setTitle("⏰ Recordatorio ABG")
 .setDescription(r.content).addFields(
  {name:"Fecha",value:`<t:${Math.floor(new Date(r.dueAt).getTime()/1000)}:F>`,inline:true},
  {name:"Repetición",value:r.recurrence==="none"?"Una vez":r.recurrence==="daily"?"Diaria":"Semanal",inline:true},
  {name:"Estado",value:r.status==="active"?"Activo":r.status==="completed"?"Completado":"Cancelado",inline:true}
 ).setTimestamp();
}
function actionRow(r){
 return new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`reminder:done:${r._id}`).setLabel("Marcar completado").setStyle(ButtonStyle.Success).setDisabled(r.status!=="active"),
  new ButtonBuilder().setCustomId(`reminder:cancel:${r._id}`).setLabel("Cancelar").setStyle(ButtonStyle.Danger).setDisabled(r.status!=="active")
 );
}
async function deliver(client,r){
 const embed=reminderEmbed(r);
 let sent=false;
 if(r.channelId){
  const channel=await client.channels.fetch(r.channelId).catch(()=>null);
  if(channel?.isTextBased()){await channel.send({content:`<@${r.creatorId}>`,embeds:[embed],allowedMentions:{users:[r.creatorId]}}).then(()=>sent=true).catch(()=>{});}
 }else{
  const user=await client.users.fetch(r.creatorId).catch(()=>null);
  if(user){await user.send({embeds:[embed]}).then(()=>sent=true).catch(()=>{});}
 }
 if(!sent){console.warn(`[Reminder] No se pudo entregar el recordatorio ${r._id}`);return;}
 r.lastSentAt=new Date();r.sentCount+=1;
 if(r.recurrence==="daily")r.dueAt=new Date(new Date(r.dueAt).getTime()+86400000);
 else if(r.recurrence==="weekly")r.dueAt=new Date(new Date(r.dueAt).getTime()+7*86400000);
 else r.status="completed";
 await r.save();
}
function registerReminders(client){
 let busy=false;
 const tick=async()=>{if(busy)return;busy=true;try{
  const due=await Reminder.find({status:"active",dueAt:{$lte:new Date()}}).sort({dueAt:1}).limit(50);
  for(const r of due)await deliver(client,r);
 }catch(e){console.error("[Reminders]",e);}finally{busy=false;}};
 client.once("clientReady",()=>{tick();setInterval(tick,15000);});
}
async function handleComponent(i,action,id){
 const r=await Reminder.findById(id);
 if(!r||r.creatorId!==i.user.id)return i.reply({content:"Este recordatorio no existe o no te pertenece.",flags:MessageFlags.Ephemeral});
 if(r.status!=="active")return i.reply({content:"Este recordatorio ya no está activo.",flags:MessageFlags.Ephemeral});
 r.status=action==="done"?"completed":"cancelled";await r.save();
 await i.update({embeds:[reminderEmbed(r)],components:[actionRow(r)]});
}
module.exports={reminderEmbed,actionRow,registerReminders,handleComponent};
