const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder}=require("discord.js");
const CustomCommand=require("../../models/CustomCommand");
const NAME=/^[a-z0-9_-]{2,32}$/;
const RESERVED=new Set(["ping","abg","help","comando-personalizado"]);
function validName(name){return NAME.test(name)&&!RESERVED.has(name);}
function render(text,i){
 return text.replace(/\{(user|username|server|memberCount|channel|date)\}/gi,(_,key)=>{
  const values={user:`<@${i.user.id}>`,username:i.user.username,server:i.guild.name,memberCount:String(i.guild.memberCount),channel:`<#${i.channelId}>`,date:new Date().toLocaleDateString("es-CL")};
  return values[key]??values[key.toLowerCase()]??"";
 });
}
async function send(i,item,ephemeral=false){
 const content=render(item.response,i);
 if(item.embed){const embed=new EmbedBuilder().setColor(0x5865F2).setDescription(content).setFooter({text:`ABG • ${item.name}`}).setTimestamp();return i.reply({embeds:[embed],ephemeral,allowedMentions:{parse:[]}});}
 return i.reply({content,ephemeral,allowedMentions:{parse:[]}});
}
module.exports={
 data:new SlashCommandBuilder().setName("comando-personalizado").setDescription("Crea y administra respuestas personalizadas del servidor")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("crear").setDescription("Crea un comando nuevo").addStringOption(o=>o.setName("nombre").setDescription("Nombre: letras, números, guion o guion bajo").setRequired(true).setMaxLength(32)).addStringOption(o=>o.setName("respuesta").setDescription("Texto de respuesta; máximo 1900 caracteres").setRequired(true).setMaxLength(1900)).addBooleanOption(o=>o.setName("embed").setDescription("Enviar la respuesta dentro de un embed")))
 .addSubcommand(s=>s.setName("editar").setDescription("Edita una respuesta").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true)).addStringOption(o=>o.setName("respuesta").setDescription("Nuevo texto").setRequired(true).setMaxLength(1900)).addBooleanOption(o=>o.setName("embed").setDescription("Usar embed")))
 .addSubcommand(s=>s.setName("eliminar").setDescription("Elimina un comando").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true)))
 .addSubcommand(s=>s.setName("listar").setDescription("Lista los comandos personalizados"))
 .addSubcommand(s=>s.setName("probar").setDescription("Prueba un comando personalizado").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true))),
 async execute(i){
  const sub=i.options.getSubcommand(),name=(i.options.getString("nombre")||"").toLowerCase().trim();
  if(sub==="probar"){
   const item=await CustomCommand.findOne({guildId:i.guildId,name,enabled:true});
   if(!item)return i.reply({content:"No existe ese comando o está desactivado.",ephemeral:true});
   return send(i,item,true);
  }
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas el permiso Gestionar servidor.",ephemeral:true});
  if(sub==="crear"){
   if(!validName(name))return i.reply({content:"Nombre inválido. Usa 2–32 caracteres: a-z, 0-9, guion o guion bajo. Ese nombre puede estar reservado.",ephemeral:true});
   const response=i.options.getString("respuesta"),embed=i.options.getBoolean("embed")??false;
   try{const item=await CustomCommand.create({guildId:i.guildId,name,response,embed,createdBy:i.user.id});return i.reply({content:`✅ Comando **${name}** creado.\nÚsalo con \`${i.client.prefix}${name}\` o pruébalo con \`/comando-personalizado probar\`.`,ephemeral:true});}
   catch(e){if(e.code===11000)return i.reply({content:"Ya existe un comando con ese nombre.",ephemeral:true});throw e;}
  }
  if(sub==="editar"){
   const item=await CustomCommand.findOne({guildId:i.guildId,name});
   if(!item)return i.reply({content:"No encontré ese comando.",ephemeral:true});
   item.response=i.options.getString("respuesta");const embed=i.options.getBoolean("embed");if(embed!==null)item.embed=embed;item.updatedBy=i.user.id;await item.save();
   return i.reply({content:`✏️ **${name}** actualizado correctamente.`,ephemeral:true});
  }
  if(sub==="eliminar"){
   const result=await CustomCommand.deleteOne({guildId:i.guildId,name});
   return i.reply({content:result.deletedCount?`🗑️ Comando **${name}** eliminado.`:"No encontré ese comando.",ephemeral:true});
  }
  const items=await CustomCommand.find({guildId:i.guildId}).sort({name:1}).limit(25).lean();
  if(!items.length)return i.reply({content:"Todavía no hay comandos personalizados.",ephemeral:true});
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🧩 Comandos personalizados").setDescription(items.map(x=>`• \`${i.client.prefix}${x.name}\` ${x.embed?"· Embed":"· Texto"} ${x.enabled?"":"· Desactivado"}`).join("\n")).setFooter({text:"ABG • Máximo 25 mostrados"});
  return i.reply({embeds:[embed],ephemeral:true});
 }
};
