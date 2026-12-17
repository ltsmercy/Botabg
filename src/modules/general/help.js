const path=require('node:path');
const {
  EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder,
  ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder,
  TextInputStyle, MessageFlags, AttachmentBuilder
}=require('discord.js');

const BANNER_PATH=path.resolve(__dirname,'../../../assets/abg-help-banner.png');
const BANNER_NAME='abg-help-banner.png';
function bannerFile(){return new AttachmentBuilder(BANNER_PATH,{name:BANNER_NAME});}
function branded(payload){return {...payload,files:[bannerFile()]};}
function applyBanner(embed){embed.setImage(`attachment://${BANNER_NAME}`);return embed;}

const CATEGORIES=[
 {name:'general',label:'General',description:'Información, estado y ayuda de ABG',emoji:'✨',color:0x5865F2},
 {name:'moderation',label:'Moderación',description:'Sanciones, advertencias y herramientas de moderación',emoji:'🛡️',color:0xED4245},
 {name:'admin',label:'Administración',description:'Configuración, seguridad y automatización del servidor',emoji:'⚙️',color:0xF1C40F},
 {name:'community',label:'Comunidad',description:'Niveles, invitaciones, eventos y participación',emoji:'🌐',color:0x57F287},
 {name:'economy',label:'Economía',description:'Monedas, recompensas, tienda e inventario',emoji:'💰',color:0xFEE75C},
 {name:'support',label:'Soporte',description:'Tickets y atención a miembros',emoji:'🎫',color:0xEB459E},
 {name:'tools',label:'Utilidades',description:'Información, perfiles, embeds y comandos personalizados',emoji:'🧰',color:0x9B59B6}
];
const PAGE_SIZE=12;
const clip=(v,n=100)=>String(v||'').slice(0,n);
const categoryOf=name=>CATEGORIES.find(c=>c.name===name);
const getCommands=client=>[...client.commands.values()].filter(c=>c?.data?.name).sort((a,b)=>a.data.name.localeCompare(b.data.name));
const getCategory=(cmd)=>CATEGORIES.some(c=>c.name===cmd.category)?cmd.category:'tools';
function getOptions(optionList=[],prefix=''){
 const out=[];
 for(const o of optionList){
  const path=prefix?`${prefix} ${o.name}`:o.name;
  if(o.type===1||o.type===2){out.push({name:path,description:o.description||'Subcomando'});if(o.options?.length)out.push(...getOptions(o.options,path));}
  else out.push({name:path,description:o.description||'Opción',required:!!o.required,type:o.type});
 }
 return out;
}
function usage(cmd){
 const data=cmd.data.toJSON?cmd.data.toJSON():cmd.data;
 const opts=getOptions(data.options||[]).filter(o=>o.type!==undefined);
 return `/${data.name}${opts.map(o=>o.required?` <${o.name}>`:` [${o.name}]`).join('')}`;
}
function buildHome(client){
 const all=getCommands(client), grouped=new Map(CATEGORIES.map(c=>[c.name,all.filter(x=>getCategory(x)===c.name)]));
 const embed=new EmbedBuilder().setColor(0x5865F2)
  .setAuthor({name:'ABG  •  CENTRO DE AYUDA',iconURL:client.user?.displayAvatarURL()})
  .setTitle('🌟 Todo lo que puedes hacer con ABG')
  .setDescription('Explora la biblioteca completa de comandos. Selecciona una categoría, busca un comando por nombre o abre su ficha para ver cómo utilizarlo.\n\n**Una guía interactiva para administrar tu comunidad.**')
  .addFields(CATEGORIES.map(c=>({name:`${c.emoji} ${c.label}  ·  ${grouped.get(c.name).length}`,value:c.description,inline:true})))
  .addFields({name:'📚 Biblioteca completa',value:`**${all.length} comandos cargados** en esta versión. Cada ficha muestra su descripción, opciones y sintaxis.`})
  .setFooter({text:'ABG • Centro de ayuda interactivo'}).setTimestamp();
 applyBanner(embed);
 return branded({embeds:[embed],components:homeRows()});
}
function homeRows(){
 const menu=new StringSelectMenuBuilder().setCustomId('help:category').setPlaceholder('📚 Selecciona una categoría')
  .addOptions({label:'Inicio · Todas las categorías',value:'home',emoji:'🏠'},...CATEGORIES.map(c=>({label:c.label,value:c.name,description:c.description.slice(0,100),emoji:c.emoji})));
 return [new ActionRowBuilder().addComponents(menu),new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('help:search').setLabel('Buscar comando').setEmoji('🔎').setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId('help:refresh:home:0').setLabel('Actualizar').setEmoji('🔄').setStyle(ButtonStyle.Secondary)
 )];
}
function categoryRows(client,category,page,totalPages,commands){
 const categoryMenu=new StringSelectMenuBuilder().setCustomId('help:category').setPlaceholder('📚 Cambiar categoría')
  .addOptions({label:'Inicio · Todas las categorías',value:'home',emoji:'🏠',default:false},...CATEGORIES.map(c=>({label:c.label,value:c.name,description:c.description.slice(0,100),emoji:c.emoji,default:c.name===category})));
 const commandMenu=new StringSelectMenuBuilder().setCustomId(`help:command:${category}:${page}`).setPlaceholder('📖 Selecciona un comando para ver su ficha')
  .addOptions(commands.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE).map(cmd=>({label:`/${cmd.data.name}`.slice(0,100),value:cmd.data.name,description:clip(cmd.data.description||'Ver detalles del comando',100)})));
 const nav=new ActionRowBuilder().addComponents(
  new ButtonBuilder().setCustomId('help:home').setLabel('Inicio').setEmoji('🏠').setStyle(ButtonStyle.Secondary),
  new ButtonBuilder().setCustomId(`help:prev:${category}:${Math.max(0,page-1)}`).setLabel('Anterior').setEmoji('◀️').setStyle(ButtonStyle.Secondary).setDisabled(page<=0),
  new ButtonBuilder().setCustomId(`help:next:${category}:${Math.min(totalPages-1,page+1)}`).setLabel('Siguiente').setEmoji('▶️').setStyle(ButtonStyle.Secondary).setDisabled(page>=totalPages-1),
  new ButtonBuilder().setCustomId('help:search').setLabel('Buscar').setEmoji('🔎').setStyle(ButtonStyle.Primary),
  new ButtonBuilder().setCustomId(`help:refresh:${category}:${page}`).setLabel('Actualizar').setEmoji('🔄').setStyle(ButtonStyle.Success)
 );
 return [new ActionRowBuilder().addComponents(categoryMenu),new ActionRowBuilder().addComponents(commandMenu),nav];
}
function buildCategory(client,category,page=0){
 const meta=categoryOf(category);if(!meta)return buildHome(client);
 const commands=getCommands(client).filter(c=>getCategory(c)===category);
 const totalPages=Math.max(1,Math.ceil(commands.length/PAGE_SIZE));page=Math.max(0,Math.min(Number(page)||0,totalPages-1));
 const current=commands.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE);
 const embed=new EmbedBuilder().setColor(meta.color).setAuthor({name:`ABG  •  ${meta.label.toUpperCase()}`,iconURL:client.user?.displayAvatarURL()})
  .setTitle(`${meta.emoji} ${meta.label}`).setDescription(`${meta.description}\n\n**${commands.length} comandos** · Página **${page+1}/${totalPages}**\nSelecciona un comando en el menú inferior para consultar su ficha completa.`)
  .addFields(current.map(cmd=>({name:`/${cmd.data.name}`,value:clip(cmd.data.description||'Sin descripción disponible',1024),inline:false})))
  .setFooter({text:`ABG • ${commands.length} comandos en esta categoría`}).setTimestamp();
 applyBanner(embed);
 return branded({embeds:[embed],components:categoryRows(client,category,page,totalPages,commands)});
}
function buildCommandDetail(client,name){
 const cmd=client.commands.get(name);if(!cmd)return {content:'❌ No encontré ese comando. Actualiza la ayuda e inténtalo nuevamente.',flags:MessageFlags.Ephemeral};
 const data=cmd.data.toJSON?cmd.data.toJSON():cmd.data,category=categoryOf(getCategory(cmd));
 const opts=getOptions(data.options||[]);
 const fields=[{name:'⌨️ Sintaxis',value:`\`${usage(cmd)}\``,inline:false}];
 if(opts.length)fields.push({name:'🧩 Opciones y parámetros',value:opts.slice(0,12).map(o=>`• **${o.name}**${o.required?' · Obligatorio':' · Opcional'} — ${o.description}`).join('\n').slice(0,1024),inline:false});
 else fields.push({name:'🧩 Parámetros',value:'Este comando no requiere opciones adicionales.',inline:false});
 fields.push({name:'🚀 Cómo usarlo',value:`Escribe ${usage(cmd)} en cualquier canal donde tengas permiso para utilizarlo. Discord mostrará los campos que debas completar.`,inline:false});
 const embed=new EmbedBuilder().setColor(category?.color||0x5865F2).setAuthor({name:'ABG • FICHA DEL COMANDO',iconURL:client.user?.displayAvatarURL()})
  .setTitle(`📘 /${data.name}`).setDescription(data.description||'Sin descripción disponible.')
  .addFields(fields).setFooter({text:`Categoría: ${category?.label||'Utilidades'} • ABG Help`}).setTimestamp();
 applyBanner(embed);
 const back=new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`help:back:${getCategory(cmd)}`).setLabel('Volver a la categoría').setEmoji('↩️').setStyle(ButtonStyle.Primary),new ButtonBuilder().setCustomId('help:home').setLabel('Inicio').setEmoji('🏠').setStyle(ButtonStyle.Secondary));
 return branded({embeds:[embed],components:[back]});
}
function buildHelpPayload(client,category='home',page=0){return category==='home'?buildHome(client):buildCategory(client,category,page);}
async function handleHelpComponent(i,client){
 const p=i.customId.split(':');
 if(i.isModalSubmit()&&p[1]==='search-submit'){
  const term=i.fields.getTextInputValue('query').trim().toLowerCase();
  const matches=getCommands(client).filter(c=>c.data.name.toLowerCase().includes(term)||(c.data.description||'').toLowerCase().includes(term)).slice(0,10);
  if(!matches.length)return i.reply({content:`No encontré comandos relacionados con **${term}**. Prueba con otra palabra.`,flags:MessageFlags.Ephemeral});
  const embed=new EmbedBuilder().setColor(0x5865F2).setTitle(`🔎 Resultados para “${term}”`).setDescription(matches.map(c=>`**/${c.data.name}**\n${c.data.description||'Sin descripción'}`).join('\n\n')).setFooter({text:`${matches.length} resultado(s) • Selecciona un comando en el menú`});
  const menu=new StringSelectMenuBuilder().setCustomId('help:search-result').setPlaceholder('📖 Abrir ficha del comando').addOptions(matches.map(c=>({label:`/${c.data.name}`.slice(0,100),value:c.data.name,description:clip(c.data.description||'Ver detalles',100)})));
  return i.reply(branded({embeds:[embed],components:[new ActionRowBuilder().addComponents(menu)],flags:MessageFlags.Ephemeral}));
 }
 if(i.isButton()&&p[1]==='search'){
  const modal=new ModalBuilder().setCustomId('help:search-submit').setTitle('Buscar en la ayuda ABG');
  const input=new TextInputBuilder().setCustomId('query').setLabel('Nombre o función del comando').setPlaceholder('Ej.: ban, invitaciones, economía...').setStyle(TextInputStyle.Short).setMinLength(1).setMaxLength(80).setRequired(true);
  modal.addComponents(new ActionRowBuilder().addComponents(input));return i.showModal(modal);
 }
 if(i.isStringSelectMenu()&&(p[1]==='command'||p[1]==='search-result'))return i.update(buildCommandDetail(client,i.values[0]));
 let category='home',page=0;
 if(p[1]==='category')category=i.values?.[0]||'home';
 else if(p[1]==='home')category='home';
 else if(p[1]==='back')category=p[2]||'home';
 else if(['refresh','prev','next'].includes(p[1])){category=p[2]||'home';page=Number(p[3])||0;}
 return i.update(buildHelpPayload(client,category,page));
}
module.exports={buildHelpPayload,handleHelpComponent,buildCommandDetail};
