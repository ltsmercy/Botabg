const {EmbedBuilder,ActionRowBuilder,StringSelectMenuBuilder,ButtonBuilder,ButtonStyle}=require("discord.js");
const CATEGORIES=[
 {name:"general",label:"General",description:"Información y estado de ABG",emoji:"✨",color:0x5865F2},
 {name:"moderation",label:"Moderación",description:"Herramientas para mantener el orden",emoji:"🛡️",color:0xED4245},
 {name:"admin",label:"Administración",description:"Configuración y protección del servidor",emoji:"⚙️",color:0xF1C40F},
 {name:"community",label:"Comunidad",description:"Niveles, eventos y participación",emoji:"🌐",color:0x57F287},
 {name:"economy",label:"Economía",description:"Monedas, tienda y carteras",emoji:"💰",color:0xFEE75C},
 {name:"support",label:"Soporte",description:"Sistema de tickets",emoji:"🎫",color:0xEB459E},
 {name:"tools",label:"Utilidades",description:"Información, perfiles y herramientas",emoji:"🧰",color:0x9B59B6}
];
const PAGE_SIZE=12;
function categoryOf(c){return CATEGORIES.find(x=>x.name===c)||null;}
function commandDescription(cmd){return cmd.data?.description||"Sin descripción disponible";}
function makeRows(category,page,totalPages){
 const select=new StringSelectMenuBuilder().setCustomId("help:category").setPlaceholder("📚 Explora una categoría de comandos").addOptions(
  {label:"Inicio · Todas las categorías",value:"home",emoji:"🏠",default:category==="home"},
  ...CATEGORIES.map(c=>({label:c.label,value:c.name,description:c.description.slice(0,100),emoji:c.emoji,default:category===c.name}))
 );
 const rows=[new ActionRowBuilder().addComponents(select)];
 const buttons=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId("help:home").setLabel("Inicio").setEmoji("🏠").setStyle(category==="home"?ButtonStyle.Primary:ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`help:prev:${category}:${Math.max(0,page-1)}`).setLabel("Anterior").setEmoji("◀️").setStyle(ButtonStyle.Secondary).setDisabled(page<=0),
  new ButtonBuilder().setCustomId(`help:next:${category}:${Math.min(totalPages-1,page+1)}`).setLabel("Siguiente").setEmoji("▶️").setStyle(ButtonStyle.Secondary).setDisabled(page>=totalPages-1),
  new ButtonBuilder().setCustomId(`help:refresh:${category}:${page}`).setLabel("Actualizar").setEmoji("🔄").setStyle(ButtonStyle.Success)
 );
 rows.push(buttons);return rows;
}
function buildHelpPayload(client,category="home",page=0){
 const all=[...client.commands.values()].sort((a,b)=>a.data.name.localeCompare(b.data.name));
 const grouped=new Map(CATEGORIES.map(c=>[c.name,all.filter(x=>x.category===c.name)]));
 const total=all.length;
 if(category==="home"||!categoryOf(category)){
  const embed=new EmbedBuilder().setColor(0x5865F2).setAuthor({name:"ABG • Centro de ayuda",iconURL:client.user?.displayAvatarURL()}).setTitle("🌟 ¡Todo lo que puedes hacer con ABG!")
   .setDescription("Tu centro de control de comandos. Selecciona una categoría en el menú para descubrir sus funciones y cómo utilizarlas.\n\n**Diseñado para tu comunidad · Fácil de usar · Interactivo**")
   .addFields(CATEGORIES.map(c=>({name:`${c.emoji} ${c.label} · ${grouped.get(c.name).length}`,value:c.description,inline:true})))
   .addFields({name:"📦 Biblioteca de comandos",value:`**${total} comandos** disponibles en esta versión. Usa el menú para consultar descripciones y nombres exactos.`})
   .setFooter({text:"ABG • Usa /help categoria:<nombre> para abrir una sección"}).setTimestamp();
  return {embeds:[embed],components:makeRows("home",0,1)};
 }
 const meta=categoryOf(category),commands=grouped.get(category)||[],totalPages=Math.max(1,Math.ceil(commands.length/PAGE_SIZE));
 page=Math.max(0,Math.min(Number(page)||0,totalPages-1));
 const slice=commands.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
 const embed=new EmbedBuilder().setColor(meta.color).setAuthor({name:`ABG • ${meta.label}`,iconURL:client.user?.displayAvatarURL()}).setTitle(`${meta.emoji} ${meta.label}`)
  .setDescription(`${meta.description}\n\n**${commands.length} comandos** · Página **${page+1}/${totalPages}**\nUsa los nombres tal como aparecen para ejecutar cada comando.`)
  .addFields(slice.map(cmd=>({name:`/${cmd.data.name}`,value:commandDescription(cmd).slice(0,1024),inline:false})))
  .setFooter({text:"ABG • Selecciona otra categoría o navega con los botones"}).setTimestamp();
 return {embeds:[embed],components:makeRows(category,page,totalPages)};
}
async function handleHelpComponent(i,client){
 const parts=i.customId.split(":");let category="home",page=0;
 if(parts[1]==="category")category=i.values?.[0]||"home";
 else if(parts[1]==="home")category="home";
 else if(parts[1]==="refresh"){category=parts[2]||"home";page=Number(parts[3])||0;}
 else if(parts[1]==="prev"||parts[1]==="next"){category=parts[2]||"home";page=Number(parts[3])||0;}
 await i.update({...buildHelpPayload(client,category,page),allowedMentions:{parse:[]}});
}
module.exports={buildHelpPayload,handleHelpComponent};
