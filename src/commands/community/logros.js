const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,ButtonBuilder,ButtonStyle,MessageFlags}=require("discord.js");
const {list,DEFINITIONS}=require("../../modules/achievements/engine");
function build(data,user,mode){
 const unlocked=data.unlocked,rows=[];
 if(mode==="progress"){
  for(const d of DEFINITIONS.filter(x=>!unlocked.has(x.key))){
   let current=0,target=1,label="";
   if(d.key.startsWith("chat_")){current=data.progress.messages.messages;target=Number(d.key.split("_")[1]);label="mensajes";}
   else if(d.key.startsWith("level_")){current=data.progress.messages.level;target=Number(d.key.split("_")[1]);label="nivel";}
   else if(d.key==="first_message"){current=data.progress.messages.messages;target=1;label="mensajes";}
   else if(d.key==="first_purchase"){current=data.progress.wallet.inventory.length;target=1;label="compras";}
   else if(d.key.startsWith("wealth_")){current=data.progress.wallet.balance+data.progress.wallet.bank;target=Number(d.key.split("_")[1]);label="monedas";}
   rows.push(`🔒 **${d.name}**\n${d.description} · ${Math.min(current,target).toLocaleString("es-CL")}/${target.toLocaleString("es-CL")} ${label}`);
  }
 }else{
  for(const d of DEFINITIONS.filter(x=>unlocked.has(x.key))){
   const row=data.rows.find(x=>x.key===d.key);
   rows.push(`🏅 **${d.name}**\n${d.description}${row?` · Desbloqueado <t:${Math.floor(new Date(row.unlockedAt).getTime()/1000)}:d>`:""}`);
  }
 }
 const embed=new EmbedBuilder().setColor(0xF1C40F).setTitle(`🏆 Logros de ${user.username}`)
  .setDescription(rows.length?rows.join("\n\n"):"Todavía no hay logros en esta sección.")
  .setFooter({text:`ABG • ${unlocked.size}/${DEFINITIONS.length} logros desbloqueados`});
 const buttons=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId(`achievements:unlocked:${user.id}`).setLabel("Desbloqueados").setEmoji("🏅").setStyle(mode==="unlocked"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`achievements:progress:${user.id}`).setLabel("En progreso").setEmoji("🔒").setStyle(mode==="progress"?ButtonStyle.Primary:ButtonStyle.Secondary)
 );
 return {embeds:[embed],components:[buttons]};
}
async function show(i,userId,mode="unlocked"){
 const user=await i.client.users.fetch(userId).catch(()=>i.user);
 const data=await list(i.guildId,userId);
 return {user,payload:build(data,user,mode)};
}
module.exports={
 data:new SlashCommandBuilder().setName("logros").setDescription("Consulta tus logros o los de otro miembro").addUserOption(o=>o.setName("usuario").setDescription("Miembro cuyos logros quieres consultar")),
 async execute(i){
  const user=i.options.getUser("usuario")||i.user;
  const result=await show(i,user.id);
  return i.reply({...result.payload,flags:MessageFlags.Ephemeral});
 },
 async handleComponent(i){
  const [,mode,userId]=i.customId.split(":");
  if(userId!==i.user.id&&!i.memberPermissions?.has("ManageGuild"))return i.reply({content:"Solo puedes consultar tus propios logros.",flags:MessageFlags.Ephemeral});
  const result=await show(i,userId,mode);
  return i.update(result.payload);
 }
};
