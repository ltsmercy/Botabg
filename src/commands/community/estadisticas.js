const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,ChannelType,MessageFlags}=require("discord.js");
const Level=require("../../models/Level");
const Wallet=require("../../models/Wallet");
const fmt=n=>Number(n||0).toLocaleString("es-CL");
async function collect(guild){
 const [members,levels,wallets,top]=await Promise.all([
  Promise.resolve(guild.memberCount||0),
  Level.aggregate([{$match:{guildId:guild.id}},{$group:{_id:null,messages:{$sum:"$messages"},xp:{$sum:"$xp"},users:{$sum:1}}}]),
  Wallet.aggregate([{$match:{guildId:guild.id}},{$group:{_id:null,balance:{$sum:"$balance"},bank:{$sum:"$bank"},users:{$sum:1}}}]),
  Level.find({guildId:guild.id}).sort({xp:-1}).limit(5).lean()
 ]);
 const lv=levels[0]||{},eco=wallets[0]||{};
 const channels=guild.channels.cache;
 return {members,humans:guild.members.cache.filter(m=>!m.user.bot).size,bots:guild.members.cache.filter(m=>m.user.bot).size,
  textChannels:channels.filter(c=>c.type===ChannelType.GuildText||c.type===ChannelType.GuildAnnouncement).size,
  voiceChannels:channels.filter(c=>c.type===ChannelType.GuildVoice||c.type===ChannelType.GuildStageVoice).size,
  categories:channels.filter(c=>c.type===ChannelType.GuildCategory).size,roles:Math.max(0,guild.roles.cache.size-1),
  messages:lv.messages||0,xp:lv.xp||0,levelUsers:lv.users||0,walletUsers:eco.users||0,
  coins:(eco.balance||0)+(eco.bank||0),top};
}
function payload(guild,d,tab){
 let embed;
 if(tab==="activity"){
  const ranked=d.top.length?d.top.map((x,i)=>`**${i+1}.** <@${x.userId}> · ${fmt(x.xp)} XP · ${fmt(x.messages)} mensajes`).join("\n"):"Todavía no hay actividad registrada.";
  embed=new EmbedBuilder().setColor(0x57F287).setTitle("📈 Actividad de la comunidad")
   .setDescription(`**Mensajes registrados:** ${fmt(d.messages)}\n**XP acumulada:** ${fmt(d.xp)}\n**Miembros con progreso:** ${fmt(d.levelUsers)}\n\n**🏆 Top 5 por experiencia**\n${ranked}`)
   .setFooter({text:"Datos del sistema de niveles de ABG"});
 }else if(tab==="economy"){
  embed=new EmbedBuilder().setColor(0xF1C40F).setTitle("💰 Economía del servidor")
   .addFields({name:"Usuarios con cartera",value:fmt(d.walletUsers),inline:true},
    {name:"Monedas en circulación",value:fmt(d.coins),inline:true})
   .setDescription("Totales combinados de las carteras y bancos registrados en ABG.")
   .setFooter({text:"ABG • Estadísticas económicas"});
 }else{
  embed=new EmbedBuilder().setColor(0x5865F2).setTitle(`📊 Estadísticas de ${guild.name}`)
   .setThumbnail(guild.iconURL({size:512}))
   .addFields(
    {name:"👥 Miembros",value:fmt(d.members),inline:true},
    {name:"🙋 Humanos en caché",value:fmt(d.humans),inline:true},
    {name:"🤖 Bots en caché",value:fmt(d.bots),inline:true},
    {name:"💬 Canales de texto",value:fmt(d.textChannels),inline:true},
    {name:"🔊 Canales de voz",value:fmt(d.voiceChannels),inline:true},
    {name:"📁 Categorías",value:fmt(d.categories),inline:true},
    {name:"🎭 Roles",value:fmt(d.roles),inline:true},
    {name:"📈 Mensajes registrados",value:fmt(d.messages),inline:true},
    {name:"⭐ Usuarios con niveles",value:fmt(d.levelUsers),inline:true}
   ).setFooter({text:"ABG • Datos actuales del servidor"}).setTimestamp();
 }
 const row=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`stats:overview:${guild.id}`).setLabel("General").setEmoji("📊").setStyle(tab==="overview"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`stats:activity:${guild.id}`).setLabel("Actividad").setEmoji("📈").setStyle(tab==="activity"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`stats:economy:${guild.id}`).setLabel("Economía").setEmoji("💰").setStyle(tab==="economy"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`stats:refresh:${guild.id}`).setLabel("Actualizar").setEmoji("🔄").setStyle(ButtonStyle.Success)
 );
 return {embeds:[embed],components:[row]};
}
module.exports={data:new SlashCommandBuilder().setName("estadisticas").setDescription("Muestra las estadísticas interactivas del servidor"),
 async execute(i){await i.deferReply({flags:MessageFlags.Ephemeral});const d=await collect(i.guild);return i.editReply(payload(i.guild,d,"overview"));},
 async handleComponent(i){
  const [,tab,guildId]=i.customId.split(":");
  if(guildId!==i.guildId)return i.reply({content:"Este panel pertenece a otro servidor.",flags:MessageFlags.Ephemeral});
  await i.deferUpdate();
  const d=await collect(i.guild);
  return i.editReply(payload(i.guild,d,tab==="refresh"?"overview":tab));
 }};
