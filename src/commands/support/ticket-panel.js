const {SlashCommandBuilder,PermissionFlagsBits}=require("discord.js");
const {showPanelManager}=require("../../modules/support/tickets");
module.exports={data:new SlashCommandBuilder().setName("ticket-panel").setDescription("Abre el administrador visual del panel de soporte").setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),async execute(i){return showPanelManager(i);}};
