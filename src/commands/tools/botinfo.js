const {SlashCommandBuilder,EmbedBuilder}=require('discord.js');
module.exports={
 data:new SlashCommandBuilder().setName('botinfo').setDescription('Muestra información y estadísticas de ABG'),
 async execute(i){
  const c=i.client,u=c.user;
  const seconds=Math.floor(c.uptime/1000),days=Math.floor(seconds/86400),hours=Math.floor(seconds%86400/3600),minutes=Math.floor(seconds%3600/60);
  const embed=new EmbedBuilder().setColor(0x5865F2).setAuthor({name:'ABG • Información del bot',iconURL:u.displayAvatarURL()}).setThumbnail(u.displayAvatarURL({size:512}))
   .setDescription('Bot modular de administración y comunidad para Discord.')
   .addFields(
    {name:'🤖 Usuario',value:`${u.tag}`,inline:true},
    {name:'🆔 ID',value:`\`${u.id}\``,inline:true},
    {name:'📅 Cuenta creada',value:`<t:${Math.floor(u.createdTimestamp/1000)}:D>`,inline:true},
    {name:'🌐 Servidores',value:String(c.guilds.cache.size),inline:true},
    {name:'👥 Usuarios visibles',value:c.guilds.cache.reduce((n,g)=>n+(g.memberCount||0),0).toLocaleString('es-CL'),inline:true},
    {name:'⚙️ Comandos',value:String(c.commands.size),inline:true},
    {name:'⏱️ Tiempo activo',value:`${days}d ${hours}h ${minutes}m`,inline:true},
    {name:'📚 Librería',value:`Discord.js ${require('discord.js').version}`,inline:true},
    {name:'🟢 Estado',value:'En línea',inline:true}
   ).setFooter({text:'ABG • Gracias por utilizar el bot'}).setTimestamp();
  return i.reply({embeds:[embed]});
 }
};
