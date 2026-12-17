const {SlashCommandBuilder,PermissionFlagsBits,ChannelType,EmbedBuilder,MessageFlags}=require('discord.js');
const AutomationRule=require('../../models/AutomationRule');
const slug=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9_-]/g,'-').replace(/-+/g,'-').replace(/^[-_]+|[-_]+$/g,'').slice(0,32);
module.exports={
 data:new SlashCommandBuilder().setName('automatizacion').setDescription('Crea y administra reglas automáticas del servidor').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
 .addSubcommand(s=>s.setName('crear').setDescription('Crea una regla que responde a un mensaje').addStringOption(o=>o.setName('nombre').setDescription('Identificador único').setRequired(true).setMaxLength(32)).addStringOption(o=>o.setName('disparador').setDescription('Texto que activará la regla').setRequired(true).setMaxLength(100)).addStringOption(o=>o.setName('respuesta').setDescription('Respuesta; usa embed: al inicio para un embed').setRequired(true).setMaxLength(1800)).addStringOption(o=>o.setName('coincidencia').setDescription('Cómo debe coincidir el texto').addChoices({name:'Contiene',value:'contains'},{name:'Exacta',value:'exact'},{name:'Comienza con',value:'starts'})).addIntegerOption(o=>o.setName('cooldown').setDescription('Segundos entre respuestas por usuario').setMinValue(0).setMaxValue(3600)).addChannelOption(o=>o.setName('canal').setDescription('Limitar la regla a un canal').addChannelTypes(ChannelType.GuildText,ChannelType.GuildAnnouncement)))
 .addSubcommand(s=>s.setName('listar').setDescription('Muestra las reglas automáticas'))
 .addSubcommand(s=>s.setName('activar').setDescription('Activa una regla').addStringOption(o=>o.setName('nombre').setDescription('Nombre de la regla').setRequired(true)))
 .addSubcommand(s=>s.setName('desactivar').setDescription('Desactiva una regla').addStringOption(o=>o.setName('nombre').setDescription('Nombre de la regla').setRequired(true)))
 .addSubcommand(s=>s.setName('eliminar').setDescription('Elimina una regla').addStringOption(o=>o.setName('nombre').setDescription('Nombre de la regla').setRequired(true))),
 async execute(i){
  const sub=i.options.getSubcommand();
  if(sub==='crear'){
   const name=slug(i.options.getString('nombre'));
   const trigger=i.options.getString('disparador').trim();
   const response=i.options.getString('respuesta').trim();
   if(!name||!trigger||!response)return i.reply({content:'Nombre, disparador y respuesta deben contener texto válido.',flags:MessageFlags.Ephemeral});
   if(trigger.length<2)return i.reply({content:'El disparador debe tener al menos 2 caracteres.',flags:MessageFlags.Ephemeral});
   if(response.toLowerCase().startsWith('embed:')&&!response.slice(6).trim())return i.reply({content:'Un embed debe incluir texto después de `embed:`.',flags:MessageFlags.Ephemeral});
   const count=await AutomationRule.countDocuments({guildId:i.guildId});
   if(count>=50)return i.reply({content:'Este servidor alcanzó el máximo de 50 reglas automáticas.',flags:MessageFlags.Ephemeral});
   try{
    const rule=await AutomationRule.create({guildId:i.guildId,name,trigger,matchType:i.options.getString('coincidencia')||'contains',response,channelId:i.options.getChannel('canal')?.id||null,cooldownSeconds:i.options.getInteger('cooldown')??10,createdBy:i.user.id});
    return i.reply({content:`✅ Regla **${rule.name}** creada y activada.`,flags:MessageFlags.Ephemeral});
   }catch(error){if(error.code===11000)return i.reply({content:'Ya existe una regla con ese nombre.',flags:MessageFlags.Ephemeral});throw error;}
  }
  if(sub==='listar'){
   const rules=await AutomationRule.find({guildId:i.guildId}).sort({createdAt:-1}).limit(25).lean();
   if(!rules.length)return i.reply({content:'No hay reglas automáticas configuradas.',flags:MessageFlags.Ephemeral});
   const embed=new EmbedBuilder().setColor(0x5865F2).setTitle('⚙️ Automatizaciones del servidor').setDescription(rules.map(r=>`${r.enabled?'🟢':'⚪'} **${r.name}** · ${r.matchType}\nDisparador: \`${r.trigger}\` · Cooldown: ${r.cooldownSeconds}s${r.channelId?` · <#${r.channelId}>`:''}`).join('\n\n').slice(0,4000)).setFooter({text:`Mostrando ${rules.length} de hasta 25 reglas`});
   return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral,allowedMentions:{parse:[]}});
  }
  const name=slug(i.options.getString('nombre'));
  if(sub==='eliminar'){
   const deleted=await AutomationRule.findOneAndDelete({guildId:i.guildId,name});
   return i.reply({content:deleted?`🗑️ Regla **${name}** eliminada.`:'No encontré esa regla.',flags:MessageFlags.Ephemeral});
  }
  const enabled=sub==='activar';
  const updated=await AutomationRule.findOneAndUpdate({guildId:i.guildId,name},{$set:{enabled}},{new:true});
  return i.reply({content:updated?`${enabled?'🟢 Activada':'⚪ Desactivada'} la regla **${name}**.`:'No encontré esa regla.',flags:MessageFlags.Ephemeral});
 }
};
