const CustomCommand=require("../models/CustomCommand");
const GuildConfig=require("../models/GuildConfig");
const {EmbedBuilder}=require("discord.js");
const cooldowns=new Map();
function registerPrefixHandler(client){
 client.on("messageCreate",async m=>{
  if(m.author.bot||!m.guild)return;
  try{
   const config=await GuildConfig.findOne({guildId:m.guild.id}).lean();
   const prefix=config?.prefix||"!";
   if(!m.content.startsWith(prefix))return;
   const [rawName]=m.content.slice(prefix.length).trim().split(/\s+/);
   const name=(rawName||"").toLowerCase();
   if(name==="ping")return m.reply({content:`Pong! ${client.ws.ping}ms`,allowedMentions:{parse:[]}});
   const item=await CustomCommand.findOne({guildId:m.guild.id,name,enabled:true}).lean();
   if(!item)return;
   const member=m.member;
   if((item.deniedRoleIds||[]).some(id=>member.roles.cache.has(id)))return;
   if(item.allowedRoleIds?.length&&!item.allowedRoleIds.some(id=>member.roles.cache.has(id))&&!member.permissions.has("Administrator"))return;
   if(item.channelIds?.length&&!item.channelIds.includes(m.channel.id))return;
   const seconds=Math.max(0,Math.min(3600,Number(item.cooldownSeconds)||0));
   const key=`${m.guild.id}:${item.name}:${m.author.id}`,now=Date.now(),last=cooldowns.get(key)||0;
   if(now-last<seconds*1000)return;
   if(seconds)cooldowns.set(key,now);
   const values={user:`<@${m.author.id}>`,username:m.author.username,server:m.guild.name,memberCount:String(m.guild.memberCount),channel:`<#${m.channel.id}>`,date:new Date().toLocaleDateString("es-CL")};
   const content=String(item.response).replace(/\{(user|username|server|memberCount|channel|date)\}/gi,(_,key)=>values[key]??values[key.toLowerCase()]??"");
   if(item.embed){const embed=new EmbedBuilder().setColor(0x5865F2).setDescription(content).setFooter({text:`ABG • ${item.name}`}).setTimestamp();return m.channel.send({embeds:[embed],allowedMentions:{parse:[]}});}
   return m.channel.send({content,allowedMentions:{parse:[]}});
  }catch(e){console.error("[CustomCommands]",e);}
 });
}
module.exports={registerPrefixHandler};
