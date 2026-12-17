const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const Level=require("../../models/Level");
const Wallet=require("../../models/Wallet");
const Achievement=require("../../models/Achievement");
const {levelFor}=require("../../modules/levels/engine");
const {wallet}=require("../../modules/economy/core");
const {DEFINITIONS}=require("../../modules/achievements/engine");
const fmt=n=>Number(n||0).toLocaleString("es-CL");
async function getData(guildId,userId){
 const [level,coins,achievements]=await Promise.all([
  Level.findOne({guildId,userId}).lean(),
  wallet(guildId,userId),
  Achievement.find({guildId,userId}).sort({unlockedAt:-1}).lean()
 ]);
 const xp=level?.xp||0,lvl=levelFor(xp),base=lvl*lvl*100,next=(lvl+1)*(lvl+1)*100;
 const progress=Math.max(0,xp-base),needed=Math.max(1,next-base);
 const rank=await Level.countDocuments({guildId,xp:{$gt:xp}})+1;
 return {level,xp,lvl,progress,needed,rank,coins,achievements};
}
function makePayload(user,data,tab){
 const unlocked=new Set(data.achievements.map(x=>x.key));
 let embed;
 if(tab==="inventory"){
  const items=data.coins.inventory||[];
  embed=new EmbedBuilder().setColor(0xF1C40F).setTitle(`🎒 Inventario de ${user.username}`)
   .setDescription(items.length?items.map(x=>`• **${x.name}** · ${fmt(x.price)} monedas`).join("\n"):"Tu inventario está vacío.")
   .addFields({name:"Artículos",value:String(items.length),inline:true})
   .setFooter({text:"ABG • Perfil"});
 }else if(tab==="achievements"){
  const recent=data.achievements.slice(0,8);
  embed=new EmbedBuilder().setColor(0xF1C40F).setTitle(`🏅 Logros de ${user.username}`)
   .setDescription(recent.length?recent.map(x=>{const d=DEFINITIONS.find(v=>v.key===x.key);return `🏆 **${d?.name||x.key}** · <t:${Math.floor(new Date(x.unlockedAt).getTime()/1000)}:d>`;}).join("\n"):"Todavía no has desbloqueado logros.")
   .addFields({name:"Progreso total",value:`**${unlocked.size}/${DEFINITIONS.length}** logros`,inline:true})
   .setFooter({text:"Usa /logros para ver todos los objetivos"});
 }else{
  const filled=Math.min(10,Math.floor(data.progress/data.needed*10));
  const bar="▰".repeat(filled)+"▱".repeat(10-filled);
  embed=new EmbedBuilder().setColor(0x5865F2).setAuthor({name:`Perfil de ${user.tag}`,iconURL:user.displayAvatarURL()})
   .setThumbnail(user.displayAvatarURL({size:512}))
   .setDescription(`**Nivel ${data.lvl}** · Posición **#${data.rank}**\n${bar}\n${fmt(data.progress)} / ${fmt(data.needed)} XP para el siguiente nivel`)
   .addFields(
    {name:"⭐ Experiencia",value:`${fmt(data.xp)} XP`,inline:true},
    {name:"💬 Mensajes",value:fmt(data.level?.messages),inline:true},
    {name:"🏅 Logros",value:`${unlocked.size}/${DEFINITIONS.length}`,inline:true},
    {name:"💵 Cartera",value:`${fmt(data.coins.balance)} monedas`,inline:true},
    {name:"🏦 Banco",value:`${fmt(data.coins.bank)} monedas`,inline:true},
    {name:"💰 Patrimonio",value:`${fmt(data.coins.balance+data.coins.bank)} monedas`,inline:true}
   ).setFooter({text:"ABG • Perfil del servidor"}).setTimestamp();
 }
 const row=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`profile:overview:${user.id}`).setLabel("Resumen").setEmoji("👤").setStyle(tab==="overview"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`profile:inventory:${user.id}`).setLabel("Inventario").setEmoji("🎒").setStyle(tab==="inventory"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`profile:achievements:${user.id}`).setLabel("Logros").setEmoji("🏅").setStyle(tab==="achievements"?ButtonStyle.Primary:ButtonStyle.Secondary)
 );
 return {embeds:[embed],components:[row]};
}
module.exports={
 data:new SlashCommandBuilder().setName("perfil").setDescription("Muestra tu perfil de ABG").addUserOption(o=>o.setName("usuario").setDescription("Perfil que quieres consultar")),
 async execute(i){
  await i.deferReply({flags:MessageFlags.Ephemeral});
  const user=i.options.getUser("usuario")||i.user;
  const data=await getData(i.guildId,user.id);
  return i.editReply(makePayload(user,data,"overview"));
 },
 async handleComponent(i){
  const [,tab,userId]=i.customId.split(":");
  if(userId!==i.user.id&&!i.memberPermissions?.has("ManageGuild"))return i.reply({content:"Solo puedes consultar tu propio perfil.",flags:MessageFlags.Ephemeral});
  const user=await i.client.users.fetch(userId).catch(()=>i.user);
  const data=await getData(i.guildId,userId);
  return i.update(makePayload(user,data,tab));
 }
};
