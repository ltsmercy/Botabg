const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
const ModCase=require("../../models/ModCase");
const {canModerate}=require("../../modules/moderation/guards");
module.exports={data:new SlashCommandBuilder().setName("modhistory").setDescription("Historial de moderación de un miembro").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)),async execute(i){
 const denied=await canModerate(i);if(denied)return i.reply({content:denied,flags:MessageFlags.Ephemeral});
 const user=i.options.getUser("usuario");
 const rows=await ModCase.find({guildId:i.guild.id,userId:user.id}).sort({createdAt:-1}).limit(10).lean();
 if(!rows.length)return i.reply({content:"Este miembro no tiene casos registrados.",flags:MessageFlags.Ephemeral});
 const e=new EmbedBuilder().setColor(0x5865F2).setTitle(`📚 Historial · ${user.tag}`)
 .setDescription(rows.map(c=>`**#${c.caseId} · ${c.action}** — <t:${Math.floor(new Date(c.createdAt).getTime()/1000)}:d>\nMotivo: ${String(c.reason||"Sin motivo").slice(0,180)}\nModerador: <@${c.moderatorId}>`).join("\n\n"))
 .setFooter({text:"Mostrando los últimos 10 casos"});
 return i.reply({embeds:[e],flags:MessageFlags.Ephemeral});
}};
