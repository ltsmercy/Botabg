const {SlashCommandBuilder,PermissionFlagsBits,MessageFlags}=require("discord.js");
const Poll=require("../../models/Poll");
const {makeEmbed,makeRows,close}=require("../../modules/polls/engine");
module.exports={
 data:new SlashCommandBuilder().setName("encuesta").setDescription("Crea y administra encuestas")
 .addSubcommand(s=>s.setName("crear").setDescription("Publica una encuesta con botones").addStringOption(o=>o.setName("pregunta").setDescription("Pregunta de la encuesta").setRequired(true).setMaxLength(180)).addStringOption(o=>o.setName("opciones").setDescription("Opciones separadas por | (2 a 5)").setRequired(true).setMaxLength(300)).addIntegerOption(o=>o.setName("duracion").setDescription("Duración en minutos; 0 = sin cierre automático").setMinValue(0).setMaxValue(10080)).addChannelOption(o=>o.setName("canal").setDescription("Canal donde publicar")))
 .addSubcommand(s=>s.setName("cerrar").setDescription("Cierra una encuesta").addStringOption(o=>o.setName("mensaje_id").setDescription("ID del mensaje").setRequired(true)))
 .addSubcommand(s=>s.setName("resultados").setDescription("Consulta resultados").addStringOption(o=>o.setName("mensaje_id").setDescription("ID del mensaje").setRequired(true))),
 async execute(i,client){
  const sub=i.options.getSubcommand();
  if(sub==="crear"){
   const options=i.options.getString("opciones").split("|").map(x=>x.trim()).filter(Boolean);
   if(options.length<2||options.length>5||new Set(options.map(x=>x.toLowerCase())).size!==options.length)return i.reply({content:"Debes indicar entre 2 y 5 opciones distintas, separadas por |.",flags:MessageFlags.Ephemeral});
   const channel=i.options.getChannel("canal")||i.channel;
   if(!channel?.isTextBased()||!channel.permissionsFor(i.guild.members.me)?.has(["SendMessages","EmbedLinks"]))return i.reply({content:"No tengo permisos para publicar en ese canal.",flags:MessageFlags.Ephemeral});
   const minutes=i.options.getInteger("duracion")??0,endsAt=minutes?new Date(Date.now()+minutes*60000):null;
   const sent=await channel.send({content:"📊 Nueva encuesta",embeds:[],components:[]});
   const p=await Poll.create({guildId:i.guildId,channelId:channel.id,messageId:sent.id,creatorId:i.user.id,question:i.options.getString("pregunta"),options,votes:{},endsAt,status:"active",anonymous:i.options.getBoolean("anonima")??true,allowChange:i.options.getBoolean("permitir-cambio")??true});
   await sent.edit({content:"",embeds:[makeEmbed(p)],components:makeRows(p)});
   return i.reply({content:`Encuesta publicada en ${channel}. ID: \`${sent.id}\``,flags:MessageFlags.Ephemeral});
  }
  const id=i.options.getString("mensaje_id"),p=await Poll.findOne({messageId:id,guildId:i.guildId});
  if(!p)return i.reply({content:"No encontré esa encuesta en este servidor.",flags:MessageFlags.Ephemeral});
  if(sub==="resultados")return require("../../modules/polls/engine").showResults(i,id);
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas el permiso Gestionar servidor para cerrar encuestas.",flags:MessageFlags.Ephemeral});
  if(p.status==="closed")return i.reply({content:"Esta encuesta ya está cerrada.",flags:MessageFlags.Ephemeral});
  await close(client,p);return i.reply({content:"Encuesta cerrada correctamente.",flags:MessageFlags.Ephemeral});
 }
};
