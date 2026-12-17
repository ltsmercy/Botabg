const {SlashCommandBuilder}=require('discord.js');
const {buildHelpPayload,handleHelpComponent}=require('../../modules/general/help');
const categories=[
 {name:'General',value:'general'},{name:'Moderación',value:'moderation'},{name:'Administración',value:'admin'},
 {name:'Comunidad',value:'community'},{name:'Economía',value:'economy'},{name:'Soporte',value:'support'},{name:'Utilidades',value:'tools'}
];
const data=new SlashCommandBuilder().setName('help').setDescription('Abre el centro de ayuda interactivo con todos los comandos de ABG')
 .addStringOption(o=>o.setName('categoria').setDescription('Abre directamente una categoría').addChoices(...categories));
module.exports={data,async execute(i,client){const category=i.options.getString('categoria')||'home';await i.reply({...buildHelpPayload(client,category,0),allowedMentions:{parse:[]}});},handleComponent:handleHelpComponent};
