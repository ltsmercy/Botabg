const {Events,EmbedBuilder}=require('discord.js');
const GuildConfig=require('../../models/GuildConfig');
const Level=require('../../models/Level');
const {evaluate}=require('../achievements/engine');
const cooldowns=new Map();
const levelFor=x=>Math.floor(Math.sqrt(Math.max(0,x)/100));
function render(template,message,record,level){return String(template||'').replace(/\{user\}/g,message.author.toString()).replace(/\{username\}/g,message.author.username).replace(/\{server\}/g,message.guild.name).replace(/\{level\}/g,String(level)).replace(/\{xp\}/g,record.xp.toLocaleString('es-CL')).replace(/\{messages\}/g,String(record.messages));}
async function grantLevelRewards(message,settings,oldLevel,newLevel){
 const rewards=(settings.rewards||[]).filter(r=>Number(r.level)>oldLevel&&Number(r.level)<=newLevel);const granted=[];
 for(const reward of rewards){const role=message.guild.roles.cache.get(reward.roleId);if(!role||role.managed||role.id===message.guild.id)continue;
  if(!message.guild.members.me?.permissions.has('ManageRoles')||role.position>=message.guild.members.me.roles.highest.position||message.member.roles.cache.has(role.id))continue;
  try{await message.member.roles.add(role,'ABG: recompensa por nivel');granted.push(role);}catch(error){console.error('[Levels] No se pudo asignar rol:',error.message);}}
 return granted;
}
function registerLevels(client){client.on(Events.MessageCreate,async message=>{try{
 if(!message.guild||message.author.bot||!message.member||message.content.trim().length<3)return;
 const cfg=await GuildConfig.findOne({guildId:message.guild.id}).lean();const settings=cfg?.levels||{};if(settings.enabled===false)return;
 const seconds=Math.max(5,Math.min(3600,Number(settings.cooldownSeconds)||60));const key=`${message.guild.id}:${message.author.id}`,now=Date.now(),last=cooldowns.get(key)||0;if(now-last<seconds*1000)return;cooldowns.set(key,now);
 const min=Math.max(1,Math.min(100,Number(settings.xpMin)||15)),max=Math.max(min,Math.min(150,Number(settings.xpMax)||25));const gain=Math.floor(Math.random()*(max-min+1))+min;
 let record=await Level.findOne({guildId:message.guild.id,userId:message.author.id});if(!record)record=new Level({guildId:message.guild.id,userId:message.author.id});
 const oldLevel=levelFor(record.xp);record.xp+=gain;record.messages+=1;record.level=levelFor(record.xp);record.lastMessageAt=new Date();await record.save();await evaluate(message.guild.id,message.author.id).catch(e=>console.error('[Achievements]',e));
 if(record.level>oldLevel){const granted=await grantLevelRewards(message,settings,oldLevel,record.level);if(settings.announce!==false){const channel=settings.channelId?message.guild.channels.cache.get(settings.channelId):message.channel;if(channel?.isTextBased()){
  const description=render(settings.message||'🎉 {user} ha subido al **nivel {level}**.',message,record,record.level);const embed=new EmbedBuilder().setColor(0x57F287).setTitle('🎉 ¡Nuevo nivel!').setDescription(description).addFields({name:'Experiencia total',value:`${record.xp.toLocaleString('es-CL')} XP`,inline:true});
  if(granted.length)embed.addFields({name:'Recompensas',value:granted.map(r=>r.toString()).join(', ')});embed.setThumbnail(message.author.displayAvatarURL()).setTimestamp();await channel.send({embeds:[embed],allowedMentions:{users:[message.author.id],roles:[]}}).catch(()=>{});
 }}}
 }catch(e){console.error('[Levels]',e);}});}
module.exports={registerLevels,levelFor};
