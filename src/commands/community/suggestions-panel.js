const {SlashCommandBuilder}=require("discord.js");
const {show}=require("../../modules/community/suggestionsPanel");
module.exports={
 data:new SlashCommandBuilder().setName("suggestions-panel").setDescription("Abre el panel interactivo de sugerencias"),
 category:"community",
 async execute(i){return show(i);}
};
