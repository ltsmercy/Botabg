const {SlashCommandBuilder,EmbedBuilder}=require('discord.js');
const dateTs=d=>Math.floor(new Date(d).getTime()/1000);
module.exports={
 data:new SlashCommandBuilder().setName('userinfo').setDescription('Muestra información detallada de un usuario').addUserOption(o=>o.setName('usuario').setDescription('Usuario que quieres consultar')),
 async execute(i){
  const user=i.options.getUser('usuario')||i.user;
  const member=i.guild.members.cache.get(user.id)||await i.guild.members.fetch(user.id).catch(()=>null);
  const full=await i.client.users.fetch(user.id,{force:true}).catch(()=>user);
  const roles=member?member.roles.cache.filter(r=>r.id!==i.guild.id).sort((a,b)=>b.position-a.position).map(r=>r.toString()):[];
  const embed=new EmbedBuilder().setColor(member?.displayColor||0x5865F2).setAuthor({name:`${full.tag||full.username}`,iconURL:full.displayAvatarURL()}).setThumbnail(full.displayAvatarURL({size:512})).setDescription(`Información de ${full}`)
   .addFields(
    {name:'🪪 Identificador',value:`\`${full.id}\``,inline:true},
    {name:'📅 Cuenta creada',value:`<t:${dateTs(full.createdAt)}:F>\n<t:${dateTs(full.createdAt)}:R>`,inline:true},
    {name:'📥 Se unió al servidor',value:member?`<t:${dateTs(member.joinedAt)}:F>\n<t:${dateTs(member.joinedAt)}:R>`:'No es miembro',inline:true},
    {name:'🎭 Roles',value:member?(roles.length?roles.slice(0,15).join(' '):'Sin roles adicionales'):'No disponible',inline:false},
    {name:'🏷️ Apodo',value:member?.nickname||'Ninguno',inline:true},
    {name:'🤖 Tipo de cuenta',value:full.bot?'Bot':'Usuario',inline:true}
   ).setFooter({text:`ABG • Información de usuario`}).setTimestamp();
  if(full.bannerURL())embed.setImage(full.bannerURL({size:1024}));
  return i.reply({embeds:[embed]});
 }
};
