const { SlashCommandBuilder, PermissionFlagsBits } = require("discord.js");

const commands = [
  new SlashCommandBuilder()
    .setName("panel")
    .setDescription("Muestra el enlace del panel de administración")
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
];

module.exports = commands;
