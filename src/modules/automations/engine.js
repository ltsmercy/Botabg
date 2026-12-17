const {Events,EmbedBuilder}=require('discord.js');
const AutomationRule=require('../../models/AutomationRule');
const cooldowns=new Map();
function matches(rule,content){
 const source=String(content||'').toLocaleLowerCase();
 const trigger=String(rule.trigger||'').toLocaleLowerCase();
 if(!trigger)return false;
 if(rule.matchType==='exact')return source.trim()===trigger.trim();
 if(rule.matchType==='starts')return source.startsWith(trigger);
 return source.includes(trigger);
}
function render(text,message){
 return String(text||'').replace(/\{user\}/g,message.author.toString())
  .replace(/\{username\}/g,message.author.username)
  .replace(/\{server\}/g,message.guild.name)
  .replace(/\{channel\}/g,message.channel.toString())
  .replace(/\{memberCount\}/g,String(message.guild.memberCount||0));
}
function registerAutomations(client){
 client.on(Events.MessageCreate,async message=>{
  if(!message.guild||message.author.bot||!message.content?.trim())return;
  try{
   const rules=await AutomationRule.find({guildId:message.guild.id,enabled:true}).sort({createdAt:1}).limit(50).lean();
   for(const rule of rules){
    if(rule.channelId&&rule.channelId!==message.channelId)continue;
    if(!matches(rule,message.content))continue;
    const key=`${rule._id}:${message.author.id}`;
    const last=cooldowns.get(key)||0;
    if(Date.now()-last<(Number(rule.cooldownSeconds)||0)*1000)continue;
    cooldowns.set(key,Date.now());
    const body=render(rule.response,message);
    if(body.startsWith('embed:')){
     const embed=new EmbedBuilder().setColor(0x5865F2).setDescription(body.slice(6).trim().slice(0,4000)).setFooter({text:`ABG · Automatización ${rule.name}`});
     await message.channel.send({embeds:[embed],allowedMentions:{parse:[]}});
    }else{
     await message.channel.send({content:body.slice(0,1900),allowedMentions:{parse:[]}});
    }
    break;
   }
   if(cooldowns.size>5000){const cutoff=Date.now()-3600000;for(const [key,time] of cooldowns){if(time<cutoff)cooldowns.delete(key);}}
  }catch(error){console.error('[Automations]',error);}
 });
}
module.exports={registerAutomations,matches,render};
