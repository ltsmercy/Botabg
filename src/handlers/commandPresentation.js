const path = require('node:path');
const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, MessageFlags } = require('discord.js');
const COLOR = 0x5865F2;
function categoryLabel(category='tools') {
  return ({admin:'Administración',community:'Comunidad',economy:'Economía',general:'General',moderation:'Moderación',support:'Soporte',tools:'Utilidades'})[category] || 'ABG';
}
function commandDescription(command) {
  try { return command.data.description || 'Comando de ABG'; } catch { return 'Comando de ABG'; }
}
function getCommandOptions(command) {
  try {
    const options = command.data.toJSON().options || [];
    if (!options.length) return 'Este comando no requiere opciones adicionales.';
    return options.slice(0, 10).map(option => {
      const required = option.required ? 'obligatorio' : 'opcional';
      const choices = option.choices?.length ? ` · opciones: ${option.choices.map(c => c.name).join(', ').slice(0, 120)}` : '';
      return `• **${option.name}** (${required}) — ${option.description || 'Sin descripción'}${choices}`;
    }).join('\n').slice(0, 900);
  } catch { return 'Completa las opciones que Discord muestre al escribir el comando.'; }
}
function makeMenu(client, command) {
  const category = command.category || 'tools';
  const entries = [...client.commands.values()].filter(c => (c.category || 'tools') === category)
    .sort((a,b) => a.data.name.localeCompare(b.data.name)).slice(0,25);
  if (!entries.length) return null;
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder()
    .setCustomId(`abgmenu:${category}`).setPlaceholder(`Explorar ${categoryLabel(category)}…`)
    .addOptions(entries.map(c => ({label:`/${c.data.name}`.slice(0,100),description:commandDescription(c).slice(0,100),value:c.data.name,default:c.data.name===command.data.name}))));
}

const PANEL_BANNERS = {
  help: 'abg-help-banner.png', panel: 'abg-control-banner.png',
  modpanel: 'abg-moderation-banner.png', automod: 'abg-automod-banner.png',
  welcome: 'abg-welcome-banner.png', autoroles: 'abg-autoroles-banner.png',
  'economy-panel': 'abg-economy-banner.png', 'ticket-panel': 'abg-support-banner.png',
  'ticket-config': 'abg-support-banner.png', 'levels-panel': 'abg-levels-banner.png',
  'suggestions-panel': 'abg-suggestions-banner.png', 'automatizaciones-panel': 'abg-automation-banner.png',
  invitaciones: 'abg-invites-banner.png'
};
function addPanelBanner(payload, command) {
  const filename = PANEL_BANNERS[command?.data?.name];
  if (!filename || !payload || typeof payload !== 'object' || Array.isArray(payload)) return payload;
  const fullPath = path.resolve(__dirname, '../../assets', filename);
  if (!require('node:fs').existsSync(fullPath)) return payload;
  const out = { ...payload };
  const embeds = [...(out.embeds || [])];
  if (embeds.length) {
    try { const first = EmbedBuilder.from(embeds[0]); first.setImage(`attachment://${filename}`); embeds[0] = first; out.embeds = embeds; } catch {}
  }
  const files = [...(out.files || [])];
  const already = files.some(f => f?.name === filename || f?.attachment?.name === filename);
  if (!already) files.push({ attachment: fullPath, name: filename });
  out.files = files;
  return out;
}

function normalizePayload(payload, client, command) {
  if (typeof payload === 'string') payload = { content: payload };
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return payload;
  payload = addPanelBanner(payload, command);
  const out = { ...payload }, embeds = [...(out.embeds || [])];
  if (!embeds.length && out.content) {
    embeds.push(new EmbedBuilder().setColor(COLOR).setTitle(`ABG · /${command.data.name}`)
      .setDescription(String(out.content).slice(0,4000))
      .addFields({name:'Comando',value:`\`/${command.data.name}\``,inline:true},{name:'Categoría',value:categoryLabel(command.category),inline:true})
      .setFooter({text:'ABG · Centro de comandos'}));
    delete out.content;
  } else if (embeds.length) {
    try { const first=EmbedBuilder.from(embeds[0]); if(!first.data.color) first.setColor(COLOR); if(!first.data.footer) first.setFooter({text:`${categoryLabel(command.category)} · ABG Bot`}); embeds[0]=first; } catch {}
  }
  if (embeds.length) out.embeds=embeds;
  const rows=[...(out.components||[])];
  const hasMenu=rows.some(r=>r.components?.some(c=>String(c.customId||'').startsWith('abgmenu:')));
  if(!hasMenu && rows.length<5){const row=makeMenu(client,command);if(row)rows.push(row);}
  if(rows.length)out.components=rows;
  return out;
}
function decorateInteraction(i,client,command){
  for(const method of ['reply','followUp','editReply']){const original=i[method].bind(i);i[method]=payload=>original(normalizePayload(payload,client,command));}
}
async function handleCommandMenu(i,client){
  const name=i.values?.[0], command=client.commands.get(name);
  if(!command)return i.reply({content:'Ese comando ya no está disponible.',flags:MessageFlags.Ephemeral});
  const embed=new EmbedBuilder().setColor(COLOR).setTitle(`📘 ABG · /${name}`).setDescription(commandDescription(command))
    .addFields({name:'Categoría',value:categoryLabel(command.category),inline:true},
      {name:'Uso',value:`Escribe **/${name}** en el chat y completa los campos que Discord solicite.`,inline:false},
      {name:'Opciones del comando',value:getCommandOptions(command),inline:false})
    .setFooter({text:'ABG · Centro de comandos'});
  return i.reply({embeds:[embed],flags:MessageFlags.Ephemeral});
}
module.exports={decorateInteraction,handleCommandMenu};
