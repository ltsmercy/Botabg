const {SlashCommandBuilder,EmbedBuilder,ActionRowBuilder,StringSelectMenuBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
const {buildHelpPayload,handleHelpComponent}=require("../../modules/general/help");
const categories=[
 {name:"general",label:"General",description:"Información y estado de ABG",emoji:"✨"},
 {name:"moderation",label:"Moderación",description:"Herramientas para mantener el orden",emoji:"🛡️"},
 {name:"admin",label:"Administración",description:"Configuración y protección del servidor",emoji:"⚙️"},
 {name:"community",label:"Comunidad",description:"Niveles, eventos y participación",emoji:"🌐"},
 {name:"economy",label:"Economía",description:"Monedas, tienda y carteras",emoji:"💰"},
 {name:"support",label:"Soporte",description:"Sistema de tickets",emoji:"🎫"},
 {name:"tools",label:"Utilidades",description:"Información, perfiles y herramientas",emoji:"🧰"}
];
const data=new SlashCommandBuilder().setName("help").setDescription("Abre la guía interactiva con todos los comandos de ABG")
 .addStringOption(o=>o.setName("categoria").setDescription("Abre directamente una categoría").addChoices(...categories.map(c=>({name:c.label,value:c.name}))));
module.exports={data,async execute(i,client){const category=i.options.getString("categoria");await i.reply({...buildHelpPayload(client,category||"home",0),allowedMentions:{parse:[]}});},handleComponent:handleHelpComponent};
