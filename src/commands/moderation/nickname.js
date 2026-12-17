const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,MessageFlags} = require("discord.js");
const data = new SlashCommandBuilder()
  .setName("nickname")
  .setDescription("Cambia o restablece el apodo de un miembro")
  .setDescriptionLocalizations({"en-US":"Change or reset a member's nickname",it:"Cambia o ripristina il soprannome di un membro"})
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
  .addSubcommand(s=>s.setName("set").setDescription("Establece un nuevo apodo").setDescriptionLocalizations({"en-US":"Set a new nickname",it:"Imposta un nuovo soprannome"})
    .addUserOption(o=>o.setName("usuario").setDescription("Miembro objetivo").setRequired(true))
    .addStringOption(o=>o.setName("apodo").setDescription("Nuevo apodo (máximo 32 caracteres)").setMaxLength(32).setRequired(true)))
  .addSubcommand(s=>s.setName("reset").setDescription("Restablece el apodo").setDescriptionLocalizations({"en-US":"Reset nickname",it:"Reimposta il soprannome"})
    .addUserOption(o=>o.setName("usuario").setDescription("Miembro objetivo").setRequired(true)));
module.exports={data,async execute(i){
  if(!i.inGuild()) return i.reply({content:"Este comando solo se puede usar en un servidor.",flags:MessageFlags.Ephemeral});
  if(!i.memberPermissions?.has(PermissionFlagsBits.ManageNicknames)) return i.reply({content:"No tienes permiso para administrar apodos.",flags:MessageFlags.Ephemeral});
  const target=await i.guild.members.fetch(i.options.getUser("usuario").id).catch(()=>null);
  if(!target) return i.reply({content:"No encontré al miembro.",flags:MessageFlags.Ephemeral});
  const bot=await i.guild.members.fetchMe();
  if(target.id===i.guild.ownerId) return i.reply({content:"No puedes cambiar el apodo del propietario del servidor.",flags:MessageFlags.Ephemeral});
  if(target.id!==i.user.id && target.roles.highest.position>=bot.roles.highest.position) return i.reply({content:"Mi rol más alto debe estar por encima del miembro.",flags:MessageFlags.Ephemeral});
  const actor=await i.guild.members.fetch(i.user.id).catch(()=>null);
  if(i.guild.ownerId!==i.user.id && target.id!==i.user.id && actor && target.roles.highest.position>=actor.roles.highest.position) return i.reply({content:"No puedes cambiar el apodo de un miembro con un rol igual o superior al tuyo.",flags:MessageFlags.Ephemeral});
  const sub=i.options.getSubcommand(), nickname=sub==="reset"?null:i.options.getString("apodo");
  try {
    await target.setNickname(nickname,`Gestionado por ${i.user.tag}`);
    const embed=new EmbedBuilder().setColor(0x5865f2).setTitle(sub==="reset"?"Apodo restablecido":"Apodo actualizado")
      .setDescription(`**Miembro:** ${target}\n**Nuevo apodo:** ${nickname||"Nombre original"}\n**Responsable:** ${i.user}`).setTimestamp();
    return i.reply({embeds:[embed]});
  } catch(error){console.error("[nickname]",error);return i.reply({content:"No pude cambiar el apodo. Revisa el permiso Administrar apodos y la jerarquía.",flags:MessageFlags.Ephemeral});}
}};
