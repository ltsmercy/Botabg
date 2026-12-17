const {SlashCommandBuilder,PermissionFlagsBits,EmbedBuilder,MessageFlags}=require("discord.js");
const ModCase=require("../../models/ModCase");
const {canModerate}=require("../../modules/moderation/guards");
module.exports={data:new SlashCommandBuilder().setName("modcase").setDescription("Consulta un caso de moderación").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addIntegerOption(o=>o.setName("numero").setDescription("Número de caso").setRequired(true).setMinValue(1)),async execute(i){
 const denied=await canModerate(i);if(denied)return i.reply({content:denied,flags:MessageFlags.Ephemeral});
 const c=await ModCase.findOne({guildId:i.guild.id,caseId:i.options.getInteger("numero")}).lean();
 if(!c)return i.reply({content:"No existe ese caso en este servidor.",flags:MessageFlags.Ephemeral});
 const e=new EmbedBuilder().setColor(0x5865F2).setTitle(`📋 Caso #${c.caseId}`)
 .addFields({name:"Acción",value:c.action,inline:true},{name:"Usuario",value:`<@${c.userId}>`,inline:true},
 {name:"Moderador",value:`<@${c.moderatorId}>`,inline:true},{name:"Motivo",value:c.reason||"Sin motivo"},
 {name:"Fecha",value:`<t:${Math.floor(new Date(c.createdAt).getTime()/1000)}:F>`},
 {name:"Estado",value:c.active?"Activo":"Registrado",inline:true});
 if(c.durationMinutes)e.addFields({name:"Duración",value:`${c.durationMinutes} minutos`,inline:true});
 return i.reply({embeds:[e],flags:MessageFlags.Ephemeral});
}};
