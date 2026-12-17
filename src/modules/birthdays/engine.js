const Birthday=require("../../models/Birthday");
const GuildConfig=require("../../models/GuildConfig");
const Wallet=require("../../models/Wallet");

function dateParts(date,timeZone){
 const parts=new Intl.DateTimeFormat("en-US",{timeZone,month:"numeric",day:"numeric",year:"numeric"}).formatToParts(date);
 const get=t=>Number(parts.find(p=>p.type===t)?.value);
 return {month:get("month"),day:get("day"),year:get("year")};
}
function birthdayToday(b,parts){
 // In non-leap years, a February 29 birthday is celebrated on February 28.
 const day=(b.month===2&&b.day===29&&parts.month===2&&parts.day===28)?28:b.day;
 return b.month===parts.month&&day===parts.day;
}
function render(template,user,guild){
 return String(template||"🎂 ¡Feliz cumpleaños, {user}!").replaceAll("{user}",`<@${user.id}>`).replaceAll("{username}",user.username).replaceAll("{server}",guild.name);
}
async function processGuild(client,guild){
 const cfg=await GuildConfig.findOne({guildId:guild.id});
 if(!cfg?.birthdays?.enabled)return;
 let parts;
 try{parts=dateParts(new Date(),cfg.birthdays.timeZone||"UTC");}
 catch{console.error(`[Birthdays] Zona horaria inválida en ${guild.id}`);return;}
 const todays=await Birthday.find({guildId:guild.id,month:parts.month});
 for(const b of todays){
  if(!birthdayToday(b,parts))continue;
  let user;
  try{user=await client.users.fetch(b.userId);}catch{continue;}
  if(b.lastRewardYear!==parts.year&&Number(cfg.birthdays.rewardCoins)>0){
   const claim=await Birthday.updateOne({_id:b._id,lastRewardYear:{$ne:parts.year}},{$set:{lastRewardYear:parts.year}});
   if(claim.modifiedCount){
    await Wallet.findOneAndUpdate({guildId:guild.id,userId:b.userId},{$setOnInsert:{guildId:guild.id,userId:b.userId},$inc:{balance:Number(cfg.birthdays.rewardCoins)}},{upsert:true,new:true});
   }
  }
  if(b.publicAnnouncement&&cfg.birthdays.channelId&&b.lastAnnouncedYear!==parts.year){
   const claim=await Birthday.updateOne({_id:b._id,lastAnnouncedYear:{$ne:parts.year}},{$set:{lastAnnouncedYear:parts.year}});
   if(claim.modifiedCount){
    const channel=await guild.channels.fetch(cfg.birthdays.channelId).catch(()=>null);
    if(channel?.isTextBased())await channel.send({content:render(cfg.birthdays.message,user,guild),allowedMentions:{users:[user.id]}}).catch(e=>console.error("[Birthdays] No se pudo anunciar:",e.message));
   }
  }
  if(!b.publicAnnouncement&&b.lastAnnouncedYear!==parts.year){
   const claim=await Birthday.updateOne({_id:b._id,lastAnnouncedYear:{$ne:parts.year}},{$set:{lastAnnouncedYear:parts.year}});
   if(claim.modifiedCount)await user.send(`🎂 ¡Feliz cumpleaños! Hoy es tu día en **${guild.name}**.`).catch(()=>{});
  }
 }
}
function registerBirthdays(client){
 const run=async()=>{for(const guild of client.guilds.cache.values()){try{await processGuild(client,guild);}catch(e){console.error(`[Birthdays] ${guild.id}:`,e);}}};
 client.once("clientReady",()=>{run();setInterval(run,60*60*1000);});
}
module.exports={registerBirthdays};
