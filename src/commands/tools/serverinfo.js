const {SlashCommandBuilder,EmbedBuilder,ChannelType}=require('discord.js');
const ts=d=>Math.floor(new Date(d).getTime()/1000);
module.exports={
 data:new SlashCommandBuilder().setName('serverinfo').setDescription('Muestra información detallada del servidor'),
 async execute(i){
  const g=i.guild;
  const [owner]=await Promise.all([g.fetchOwner().catch(()=>null)]);
  const members=g.members.cache;
  const channels=g.channels.cache;
  const text=channels.filter(c=>[ChannelType.GuildText,ChannelType.GuildAnnouncement].includes(c.type)).size;
  const voice=channels.filter(c=>[ChannelType.GuildVoice,ChannelType.GuildStageVoice].includes(c.type)).size;
  const forums=channels.filter(c=>[ChannelType.GuildForum,ChannelType.GuildMedia].includes(c.type)).size;
  const humans=members.filter(m=>!m.user.bot).size,bots=members.filter(m=>m.user.bot).size;
  const embed=new EmbedBuilder().setColor(g.members.me?.displayColor||0x5865F2).setAuthor({name:g.name,iconURL:g.iconURL({size:256})||undefined})
   .setDescription(g.description||'Información general del servidor.')
   .addFields(
    {name:'🆔 ID',value:`\`${g.id}\``,inline:true},
    {name:'👑 Propietario',value:owner?`${owner.user.tag}`:'No disponible',inline:true},
    {name:'📅 Creado',value:`<t:${ts(g.createdAt)}:F>\n<t:${ts(g.createdAt)}:R>`,inline:true},
    {name:'👥 Miembros',value:`**${g.memberCount.toLocaleString('es-CL')}** total\n${humans.toLocaleString('es-CL')} usuarios · ${bots.toLocaleString('es-CL')} bots en caché`,inline:true},
    {name:'💬 Canales',value:`${text} texto · ${voice} voz · ${forums} foros`,inline:true},
    {name:'🎭 Roles',value:String(g.roles.cache.size-1),inline:true},
    {name:'🚀 Nivel de mejora',value:`Nivel ${g.premiumTier}`,inline:true},
    {name:'😀 Emojis',value:String(g.emojis.cache.size),inline:true},
    {name:'🔐 Verificación',value:String(g.verificationLevel),inline:true}
   ).setFooter({text:'ABG • Información del servidor'}).setTimestamp();
  if(g.iconURL({size:512}))embed.setThumbnail(g.iconURL({size:512}));
  if(g.bannerURL())embed.setImage(g.bannerURL({size:1024}));
  return i.reply({embeds:[embed]});
 }
};
