const {SlashCommandBuilder,PermissionFlagsBits}=require('discord.js');
const {show}=require('../../modules/automations/panel');
module.exports={data:new SlashCommandBuilder().setName('automatizaciones-panel').setDescription('Abre el panel visual de reglas automáticas').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),category:'admin',async execute(i){return show(i);}};
