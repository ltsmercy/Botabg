const {SlashCommandBuilder,PermissionFlagsBits}=require("discord.js");
const {setupJoin}=require("../../modules/community/selfRoles");
module.exports={data:new SlashCommandBuilder().setName("autoroles-auto").setDescription("Configura roles automáticos al entrar al servidor").setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),async execute(i){return setupJoin(i);}};
