const CustomCommand=require("../models/CustomCommand");
const {EmbedBuilder}=require("discord.js");
function registerPrefixHandler(client){
 client.on("messageCreate",async m=>{
  if(m.author.bot||!m.guild||!m.content.startsWith(client.prefix))return;
  const [rawName]=m.content.slice(client.prefix.length).trim().split(/\s+/);
  const name=(rawName||"").toLowerCase();
  if(name==="ping")return m.reply({content:`Pong! ${client.ws.ping}ms`,allowedMentions:{parse:[]}});
  try{
   const item=await CustomCommand.findOne({guildId:m.guild.id,name,enabled:true}).lean();
   if(!item)return;
   const values={user:`<@${m.author.id}>`,username:m.author.username,server:m.guild.name,memberCount:String(m.guild.memberCount),channel:`<#${m.channel.id}>`,date:new Date().toLocaleDateString("es-CL")};
   const content=item.response.replace(/\{(user|username|server|memberCount|channel|date)\}/gi,(_,key)=>values[key]??values[key.toLowerCase()]??"");
   if(item.embed){const embed=new EmbedBuilder().setColor(0x5865F2).setDescription(content).setFooter({text:`ABG • ${item.name}`}).setTimestamp();return m.channel.send({embeds:[embed],allowedMentions:{parse:[]}});}
   return m.channel.send({content,allowedMentions:{parse:[]}});
  }catch(e){console.error("[CustomCommands]",e);}
 });
}
module.exports={registerPrefixHandler};
