const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle}=require('discord.js');
module.exports={
 data:new SlashCommandBuilder().setName('avatar').setDescription('Muestra el avatar de un usuario en alta resolución').addUserOption(o=>o.setName('usuario').setDescription('Usuario del que quieres ver el avatar')),
 async execute(i){
  const user=await i.client.users.fetch((i.options.getUser('usuario')||i.user).id,{force:true}).catch(()=>i.options.getUser('usuario')||i.user);
  const png=user.displayAvatarURL({extension:'png',size:4096});
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle(`🖼️ Avatar de ${user.username}`).setImage(png).setFooter({text:'ABG • Avatar en alta resolución'});
  const row=new ActionRowBuilder().addComponents(new ButtonBuilder().setLabel('Abrir PNG').setStyle(ButtonStyle.Link).setURL(png));
  const gif=user.avatar?.startsWith('a_')?user.displayAvatarURL({extension:'gif',size:4096}):null;
  if(gif)row.addComponents(new ButtonBuilder().setLabel('Abrir GIF').setStyle(ButtonStyle.Link).setURL(gif));
  return i.reply({embeds:[embed],components:[row]});
 }
};
