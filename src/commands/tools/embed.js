const {SlashCommandBuilder,PermissionFlagsBits,ModalBuilder,ActionRowBuilder,TextInputBuilder,TextInputStyle}=require('discord.js');
function editor(id,data={}){
 const modal=new ModalBuilder().setCustomId(id).setTitle('ABG · Creador de embeds');
 const fields=[
  ['title','Título (opcional)',TextInputStyle.Short,false,256,data.title||''],
  ['description','Descripción del embed',TextInputStyle.Paragraph,true,3500,data.description||''],
  ['color','Color HEX (ej. #5865F2)',TextInputStyle.Short,false,7,data.color||'#5865F2'],
  ['image','Imagen HTTPS (opcional)',TextInputStyle.Short,false,500,data.imageUrl||''],
  ['footer','Pie de página (opcional)',TextInputStyle.Short,false,2048,data.footer||'']
 ];
 for(const [key,label,style,required,max,value] of fields){const input=new TextInputBuilder().setCustomId(key).setLabel(label).setStyle(style).setRequired(required).setMaxLength(max);if(value)input.setValue(value);modal.addComponents(new ActionRowBuilder().addComponents(input));}
 return modal;
}
module.exports={data:new SlashCommandBuilder().setName('embed').setDescription('Crea y publica un embed personalizado').setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),async execute(i){return i.showModal(editor('embed:create'));}};
