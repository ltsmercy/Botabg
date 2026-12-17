const {SlashCommandBuilder,PermissionFlagsBits}=require("discord.js");
const {controlPanel}=require("../../modules/community/tempVoice");
module.exports={data:new SlashCommandBuilder().setName("canal-control").setDescription("Abre los controles de tu sala temporal").setDefaultMemberPermissions(PermissionFlagsBits.ViewChannel),async execute(i){return controlPanel(i);}};
