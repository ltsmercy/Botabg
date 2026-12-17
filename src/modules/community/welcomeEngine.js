const {Events,EmbedBuilder,AttachmentBuilder}=require("discord.js");
const {renderWelcomeCard,renderGoodbyeCard}=require("./welcomeCard");
const GuildConfig=require("../../models/GuildConfig");
function render(template,member){return String(template||"").replaceAll("{user}",`${member}`).replaceAll("{username}",member.user.username).replaceAll("{server}",member.guild.name).replaceAll("{count}",String(member.guild.memberCount));}
function registerWelcome(client){
 client.on(Events.GuildMemberAdd,async member=>{
  const c=await GuildConfig.findOne({guildId:member.guild.id});
  if(!c?.welcome?.enabled||!c.welcome.channelId)return;
  const ch=await member.guild.channels.fetch(c.welcome.channelId).catch(()=>null);
  if(!ch?.isTextBased())return;
  const e=new EmbedBuilder().setColor(c.welcome.color||"#5865F2")
   .setTitle(render(c.welcome.title||"¡Nuevo miembro!",member))
   .setDescription(render(c.welcome.message,member))
   .setThumbnail(member.user.displayAvatarURL())
   .setFooter({text:render(c.welcome.footer||`Miembro #${member.guild.memberCount}`,member)});
  if(c.welcome.cardEnabled){
   try{
    const buffer=await renderWelcomeCard(member,c.welcome);
    const attachment=new AttachmentBuilder(buffer,{name:"abg-welcome.png"});
    e.setImage("attachment://abg-welcome.png");
    await ch.send({embeds:[e],files:[attachment],allowedMentions:{users:[member.id]}});
    return;
   }catch(err){console.error("[WelcomeCard] Error al generar tarjeta:",err.message);}
  }
  if(c.welcome.imageUrl)e.setImage(c.welcome.imageUrl);
  await ch.send({embeds:[e],allowedMentions:{users:[member.id]}}).catch(err=>console.error("[Welcome] No se pudo enviar:",err.message));
 });
 client.on(Events.GuildMemberRemove,async member=>{
  const c=await GuildConfig.findOne({guildId:member.guild.id});
  if(!c?.goodbye?.enabled||!c.goodbye.channelId)return;
  const ch=await member.guild.channels.fetch(c.goodbye.channelId).catch(()=>null);
  if(!ch?.isTextBased())return;
  const e=new EmbedBuilder().setColor(c.goodbye.color||"#747F8D")
   .setTitle(render(c.goodbye.title||"👋 Hasta pronto",member))
   .setDescription(render(c.goodbye.message,member)).setThumbnail(member.user.displayAvatarURL());
  if(c.goodbye.cardEnabled){
   try{
    const buffer=await renderGoodbyeCard(member,c.goodbye);
    const attachment=new AttachmentBuilder(buffer,{name:"abg-goodbye.png"});
    e.setImage("attachment://abg-goodbye.png");
    await ch.send({embeds:[e],files:[attachment],allowedMentions:{users:[member.id]}});
    return;
   }catch(err){console.error("[GoodbyeCard] Error al generar tarjeta:",err.message);}
  }
  if(c.goodbye.imageUrl)e.setImage(c.goodbye.imageUrl);
  if(c.goodbye.footer)e.setFooter({text:render(c.goodbye.footer,member)});
  await ch.send({embeds:[e],allowedMentions:{users:[member.id]}}).catch(()=>{});
 });
}
module.exports={registerWelcome};
