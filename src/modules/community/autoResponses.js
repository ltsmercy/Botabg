const AutoResponse=require("../../models/AutoResponse");
const {EmbedBuilder}=require("discord.js");
const cooldowns=new Map();
function render(text,m){
 const values={user:`<@${m.author.id}>`,username:m.author.username,server:m.guild.name,channel:`<#${m.channel.id}>`,memberCount:String(m.guild.memberCount)};
 return text.replace(/\{(user|username|server|channel|memberCount)\}/gi,(_,k)=>values[k]??"");
}
function registerAutoResponses(client){
 client.on("messageCreate",async m=>{
  if(!m.guild||m.author.bot||!m.content||m.content.startsWith(client.prefix))return;
  try{
   const rules=await AutoResponse.find({guildId:m.guild.id,enabled:true}).lean();
   const normalized=m.content.trim().toLocaleLowerCase();
   for(const rule of rules){
    if(rule.channelIds?.length&&!rule.channelIds.includes(m.channelId))continue;
    const trigger=rule.trigger.toLocaleLowerCase();
    const matched=rule.matchType==="exact"?normalized===trigger:
     rule.matchType==="starts"?normalized.startsWith(trigger):normalized.includes(trigger);
    if(!matched)continue;
    const key=`${rule._id}:${m.author.id}`,now=Date.now(),until=cooldowns.get(key)||0;
    if(now<until)continue;
    cooldowns.set(key,now+(rule.cooldownSeconds||0)*1000);
    if(cooldowns.size>5000){for(const [k,v] of cooldowns)if(v<now)cooldowns.delete(k);}
    const content=render(rule.response,m);
    if(rule.response.startsWith("embed:")){
     const description=render(rule.response.slice(6).trim(),m);
     const embed=new EmbedBuilder().setColor(0x5865F2).setDescription(description).setFooter({text:`ABG • ${rule.name}`});
     await m.channel.send({embeds:[embed],allowedMentions:{parse:[]}});
    }else await m.channel.send({content,allowedMentions:{parse:[]}});
    break;
   }
  }catch(e){console.error("[AutoResponses]",e);}
 });
}
module.exports={registerAutoResponses};
