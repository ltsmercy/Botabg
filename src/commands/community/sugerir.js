const {SlashCommandBuilder}=require("discord.js");
const engine=require("../../modules/community/suggestions");
module.exports={
 data:new SlashCommandBuilder().setName("sugerir").setDescription("Envía una sugerencia para este servidor")
  .addStringOption(o=>o.setName("texto").setDescription("Explica tu sugerencia").setRequired(true).setMinLength(5).setMaxLength(1800)),
 async execute(i){return engine.submitSuggestion(i,i.options.getString("texto"));}
};
