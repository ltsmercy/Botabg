const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
const Giveaway=require("../../models/Giveaway");
const {formatEmbed,row,finish}=require("../../modules/giveaways/engine");
const duration=n=>n*60*1000;
module.exports={
 data:new SlashCommandBuilder().setName("giveaway").setDescription("Administra sorteos de ABG")
 .addSubcommand(s=>s.setName("crear").setDescription("Crea un sorteo").addStringOption(o=>o.setName("premio").setDescription("Premio del sorteo").setRequired(true).setMaxLength(150)).addIntegerOption(o=>o.setName("duracion").setDescription("Duración en minutos").setRequired(true).setMinValue(1).setMaxValue(10080)).addIntegerOption(o=>o.setName("ganadores").setDescription("Cantidad de ganadores").setMinValue(1).setMaxValue(20)).addChannelOption(o=>o.setName("canal").setDescription("Canal donde publicar el sorteo")))
 .addSubcommand(s=>s.setName("finalizar").setDescription("Finaliza un sorteo").addStringOption(o=>o.setName("mensaje_id").setDescription("ID del mensaje del sorteo").setRequired(true)))
 .addSubcommand(s=>s.setName("reelegir").setDescription("Vuelve a elegir ganadores").addStringOption(o=>o.setName("mensaje_id").setDescription("ID del mensaje del sorteo").setRequired(true)))
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
 async execute(i,client){
  const sub=i.options.getSubcommand();
  if(sub==="crear"){
   const channel=i.options.getChannel("canal")||i.channel;
   if(!channel?.isTextBased()||!channel.permissionsFor(i.guild.members.me)?.has(["SendMessages","EmbedLinks"]))return i.reply({content:"No tengo permisos para publicar en ese canal.",flags:MessageFlags.Ephemeral});
   const prize=i.options.getString("premio"),minutes=i.options.getInteger("duracion"),winnersCount=i.options.getInteger("ganadores")||1,endsAt=new Date(Date.now()+duration(minutes));
   const draft={guildId:i.guildId,channelId:channel.id,hostId:i.user.id,prize,winnersCount,endsAt,participants:[],status:"active"};
   const sent=await channel.send({embeds:[new EmbedBuilder().setColor(0xF1C40F).setTitle("🎉 ¡SORTEO ABIERTO!").setDescription(`🎁 **Premio:** ${prize}\n🏆 **Ganadores:** ${winnersCount}\n👥 **Participantes:** 0\n⏰ Termina <t:${Math.floor(endsAt.getTime()/1000)}:R>`).setFooter({text:`Organizado por ${i.user.tag}`})],components:[]});
   const g=await Giveaway.create({...draft,messageId:sent.id});
   await sent.edit({embeds:[formatEmbed(g)],components:[row(g)]});
   return i.reply({content:`Sorteo publicado correctamente en ${channel}.`,flags:MessageFlags.Ephemeral});
  }
  const id=i.options.getString("mensaje_id");
  const g=await Giveaway.findOne({messageId:id,guildId:i.guildId});
  if(!g)return i.reply({content:"No encontré ese sorteo en este servidor.",flags:MessageFlags.Ephemeral});
  if(sub==="finalizar"){
   if(g.status==="ended")return i.reply({content:"Ese sorteo ya está finalizado.",flags:MessageFlags.Ephemeral});
   await finish(client,g);return i.reply({content:"Sorteo finalizado y ganadores seleccionados.",flags:MessageFlags.Ephemeral});
  }
  if(sub==="reelegir"){
   if(g.status!=="ended")return i.reply({content:"Primero debes finalizar el sorteo.",flags:MessageFlags.Ephemeral});
   const pool=[...g.participants];const winners=[];
   while(pool.length&&winners.length<g.winnersCount){const n=Math.floor(Math.random()*pool.length);winners.push(pool.splice(n,1)[0]);}
   g.winners=winners;await g.save();
   const channel=await client.channels.fetch(g.channelId).catch(()=>null),msg=await channel?.messages.fetch(g.messageId).catch(()=>null);
   if(msg)await msg.edit({embeds:[formatEmbed(g)],components:[row(g)]});
   if(channel&&winners.length)await channel.send(`🔁 Nuevos ganadores de **${g.prize}**: ${winners.map(x=>`<@${x}>`).join(", ")}`);
   return i.reply({content:winners.length?"Se eligieron nuevos ganadores.":"No hay participantes para elegir.",flags:MessageFlags.Ephemeral});
  }
 }
};
