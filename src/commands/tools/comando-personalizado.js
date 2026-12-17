const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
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
 .addSubcommand(s=>s.setName("probar").setDescription("Prueba un comando personalizado").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true)))
 .addSubcommand(s=>s.setName("configurar").setDescription("Configura permisos, canales y cooldown").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true)).addStringOption(o=>o.setName("roles-permitidos").setDescription("IDs de roles permitidos separados por coma").setMaxLength(1000)).addStringOption(o=>o.setName("roles-bloqueados").setDescription("IDs de roles bloqueados separados por coma").setMaxLength(1000)).addStringOption(o=>o.setName("canales").setDescription("IDs de canales permitidos separados por coma; vacío = todos").setMaxLength(1000)).addIntegerOption(o=>o.setName("cooldown").setDescription("Segundos entre usos por usuario (0-3600)").setMinValue(0).setMaxValue(3600)))
 .addSubcommand(s=>s.setName("estado").setDescription("Activa o desactiva un comando").addStringOption(o=>o.setName("nombre").setDescription("Nombre del comando").setRequired(true)).addBooleanOption(o=>o.setName("activo").setDescription("Estado del comando").setRequired(true))),
 async execute(i){
  const sub=i.options.getSubcommand(),name=(i.options.getString("nombre")||"").toLowerCase().trim();
  if(sub==="probar"){
   const item=await CustomCommand.findOne({guildId:i.guildId,name,enabled:true});
   if(!item)return i.reply({content:"No existe ese comando o está desactivado.",flags:MessageFlags.Ephemeral});
   return send(i,item,true);
  }
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas el permiso Gestionar servidor.",flags:MessageFlags.Ephemeral});
  if(sub==="crear"){
   if(!validName(name))return i.reply({content:"Nombre inválido. Usa 2–32 caracteres: a-z, 0-9, guion o guion bajo. Ese nombre puede estar reservado.",flags:MessageFlags.Ephemeral});
   const response=i.options.getString("respuesta"),embed=i.options.getBoolean("embed")??false;
   try{const item=await CustomCommand.create({guildId:i.guildId,name,response,embed,createdBy:i.user.id});return i.reply({content:`✅ Comando **${name}** creado.\nÚsalo con \`${i.client.prefix}${name}\` o pruébalo con \`/comando-personalizado probar\`.`,flags:MessageFlags.Ephemeral});}
   catch(e){if(e.code===11000)return i.reply({content:"Ya existe un comando con ese nombre.",flags:MessageFlags.Ephemeral});throw e;}
  }
  if(sub==="editar"){
   const item=await CustomCommand.findOne({guildId:i.guildId,name});
   if(!item)return i.reply({content:"No encontré ese comando.",flags:MessageFlags.Ephemeral});
   item.response=i.options.getString("respuesta");const embed=i.options.getBoolean("embed");if(embed!==null)item.embed=embed;item.updatedBy=i.user.id;await item.save();
   return i.reply({content:`✏️ **${name}** actualizado correctamente.`,flags:MessageFlags.Ephemeral});
  }
  if(sub==="eliminar"){
   const result=await CustomCommand.deleteOne({guildId:i.guildId,name});
   return i.reply({content:result.deletedCount?`🗑️ Comando **${name}** eliminado.`:"No encontré ese comando.",flags:MessageFlags.Ephemeral});
  }
  if(sub==="configurar"||sub==="estado"){
   const item=await CustomCommand.findOne({guildId:i.guildId,name});
   if(!item)return i.reply({content:"No encontré ese comando.",flags:MessageFlags.Ephemeral});
   if(sub==="estado"){item.enabled=i.options.getBoolean("activo");await item.save();return i.reply({content:`Comando **${name}** ${item.enabled?"activado":"desactivado"}.`,flags:MessageFlags.Ephemeral});}
   const parseIds=(value)=>value===null?null:[...new Set(value.split(",").map(x=>x.trim()).filter(Boolean))];
   const allowed=parseIds(i.options.getString("roles-permitidos"));
   const denied=parseIds(i.options.getString("roles-bloqueados"));
   const channels=parseIds(i.options.getString("canales"));
   const cooldown=i.options.getInteger("cooldown");
   const valid=ids=>!ids||ids.every(id=>/^\\d{17,20}$/.test(id));
   if(!valid(allowed)||!valid(denied)||!valid(channels))return i.reply({content:"Hay IDs inválidos. Copia los IDs de Discord (17 a 20 dígitos).",flags:MessageFlags.Ephemeral});
   if(allowed!==null)item.allowedRoleIds=allowed;
   if(denied!==null)item.deniedRoleIds=denied;
   if(channels!==null)item.channelIds=channels;
   if(cooldown!==null)item.cooldownSeconds=cooldown;
   await item.save();
   return i.reply({content:`⚙️ Configuración de **${name}** guardada.\\nRoles permitidos: ${item.allowedRoleIds.length||"Todos"}\\nRoles bloqueados: ${item.deniedRoleIds.length||"Ninguno"}\\nCanales: ${item.channelIds.length||"Todos"}\\nCooldown: ${item.cooldownSeconds}s`,flags:MessageFlags.Ephemeral});
  }
  const items=await CustomCommand.find({guildId:i.guildId}).sort({name:1}).limit(25).lean();
  if(!items.length)return i.reply({content:"Todavía no hay comandos personalizados.",flags:MessageFlags.Ephemeral});
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle("🧩 Comandos personalizados").setDescription(items.map(x=>`• \`${i.client.prefix}${x.name}\` ${x.embed?"· Embed":"· Texto"} ${x.enabled?"":"· Desactivado"}`).join("\n")).setFooter({text:"ABG • Máximo 25 mostrados"});
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
 }
};
