const {SlashCommandBuilder,PermissionFlagsBits,MessageFlags}=require("discord.js");
const Warning=require("../../models/Warning");
const {canModerate}=require("../../modules/moderation/guards");
module.exports={data:new SlashCommandBuilder().setName("warnings").setDescription("Consulta advertencias activas").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)),async execute(i){
 const d=await canModerate(i);if(d)return i.reply({content:d,flags:MessageFlags.Ephemeral});
 const id=i.options.getUser("usuario").id,rows=await Warning.find({guildId:i.guild.id,userId:id,active:true}).sort({createdAt:-1}).limit(15);
 return i.reply({content:rows.length?rows.map((w,n)=>`${n+1}. ${w.reason} — <@${w.moderatorId}>`).join("\n"):"Sin advertencias activas.",flags:MessageFlags.Ephemeral});
}};
