const {SlashCommandBuilder,PermissionFlagsBits,MessageFlags}=require("discord.js");
const Warning=require("../../models/Warning");
const {canModerate}=require("../../modules/moderation/guards");
const {createCase}=require("../../modules/moderation/actions");
module.exports={data:new SlashCommandBuilder().setName("clearwarnings").setDescription("Desactiva advertencias").setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers).addUserOption(o=>o.setName("usuario").setDescription("Miembro").setRequired(true)),async execute(i){
 const d=await canModerate(i);if(d)return i.reply({content:d,flags:MessageFlags.Ephemeral});
 const id=i.options.getUser("usuario").id;
 const r=await Warning.updateMany({guildId:i.guild.id,userId:id,active:true},{$set:{active:false}});
 if(r.modifiedCount)await createCase(i,{targetId:id,action:"warnings_clear",reason:`Se desactivaron ${r.modifiedCount} advertencias`,metadata:{clearedCount:r.modifiedCount},active:false});
 return i.reply({content:`🧹 ${r.modifiedCount} advertencias desactivadas${r.modifiedCount? " · Caso registrado en el historial.": "."}`,flags:MessageFlags.Ephemeral});
}};
