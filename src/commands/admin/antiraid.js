const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
const GuildConfig=require("../../models/GuildConfig");
const data=new SlashCommandBuilder().setName("antiraid").setDescription("Configura la protección contra entradas masivas")
 .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName("estado").setDescription("Consulta el estado de Anti-Raid"))
 .addSubcommand(s=>s.setName("activar").setDescription("Activa y configura la protección")
  .addIntegerOption(o=>o.setName("umbral").setDescription("Entradas necesarias para activar (2-50)").setMinValue(2).setMaxValue(50).setRequired(true))
  .addIntegerOption(o=>o.setName("ventana").setDescription("Ventana en segundos (5-300)").setMinValue(5).setMaxValue(300).setRequired(true))
  .addStringOption(o=>o.setName("accion").setDescription("Acción al detectar una entrada masiva").addChoices({name:"Solo alertar (recomendado)",value:"alert"},{name:"Timeout 10 minutos",value:"timeout"})))
 .addSubcommand(s=>s.setName("desactivar").setDescription("Desactiva Anti-Raid"))
 .addSubcommand(s=>s.setName("confiar").setDescription("Añade un usuario a la lista de confianza").addUserOption(o=>o.setName("usuario").setDescription("Usuario de confianza").setRequired(true)))
 .addSubcommand(s=>s.setName("quitar-confianza").setDescription("Quita un usuario de la lista de confianza").addUserOption(o=>o.setName("usuario").setDescription("Usuario").setRequired(true)));
async function get(guildId){let c=await GuildConfig.findOne({guildId});if(!c)c=await GuildConfig.create({guildId});return c;}
module.exports={data,async execute(i){if(!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild))return i.reply({content:"Necesitas Administrar servidor para usar Anti-Raid.",flags:MessageFlags.Ephemeral});
 const sub=i.options.getSubcommand(),cfg=await get(i.guildId);cfg.antiRaid=cfg.antiRaid||{};
 if(sub==="activar"){
  cfg.antiRaid.enabled=true;cfg.antiRaid.threshold=i.options.getInteger("umbral");cfg.antiRaid.windowSeconds=i.options.getInteger("ventana");cfg.antiRaid.action=i.options.getString("accion")||"alert";await cfg.save();
  return i.reply({embeds:[new EmbedBuilder().setColor(0x57F287).setTitle("🛡️ Anti-Raid activado").setDescription(`Umbral: **${cfg.antiRaid.threshold} entradas** en **${cfg.antiRaid.windowSeconds}s**.\nAcción: **${cfg.antiRaid.action==="timeout"?"Timeout de 10 minutos":"Solo alertas"}**.\n\nLa opción de alertas es la recomendada para comenzar.`)],flags:MessageFlags.Ephemeral});
 }
 if(sub==="desactivar"){cfg.antiRaid.enabled=false;await cfg.save();return i.reply({content:"🔕 Anti-Raid desactivado.",flags:MessageFlags.Ephemeral});}
 if(sub==="confiar"||sub==="quitar-confianza"){
  const user=i.options.getUser("usuario"),ids=cfg.antiRaid.trustedUserIds||[];
  cfg.antiRaid.trustedUserIds=sub==="confiar"?[...new Set([...ids,user.id])]:ids.filter(x=>x!==user.id);await cfg.save();
  return i.reply({content:sub==="confiar"?`✅ ${user.tag} añadido a la lista de confianza.`:`✅ ${user.tag} quitado de la lista de confianza.`,flags:MessageFlags.Ephemeral});
 }
 const ar=cfg.antiRaid;const embed=new EmbedBuilder().setColor(ar.enabled?0x57F287:0x747F8D).setTitle("🛡️ Estado de Anti-Raid")
  .addFields({name:"Estado",value:ar.enabled?"🟢 Activado":"🔴 Desactivado",inline:true},{name:"Umbral",value:String(ar.threshold||6),inline:true},{name:"Ventana",value:`${ar.windowSeconds||20}s`,inline:true},{name:"Acción",value:ar.action==="timeout"?"Timeout 10 min":"Solo alertas",inline:true},{name:"Lista de confianza",value:String((ar.trustedUserIds||[]).length),inline:true})
  .setFooter({text:"Configura con /antiraid activar"});return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
}};
