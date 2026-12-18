const { SlashCommandBuilder } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("Muestra el enlace del panel de administración")
];

module.exports = commands;
