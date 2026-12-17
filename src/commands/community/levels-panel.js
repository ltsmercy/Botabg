const {SlashCommandBuilder}=require("discord.js");
const {show}=require("../../modules/levels/panel");
module.exports={
 data:new SlashCommandBuilder().setName("levels-panel").setDescription("Abre el panel interactivo de niveles y experiencia"),
 async execute(i){return show(i);}
};
