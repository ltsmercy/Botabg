const path = require('node:path');
const {
  SlashCommandBuilder, EmbedBuilder, ActionRowBuilder,
  StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, AttachmentBuilder, MessageFlags
} = require('discord.js');

const PANELS = [
  { label: 'Moderación', value: 'modpanel', description: 'Advertencias, expulsiones, baneos y timeout', emoji: '🛡️' },
  { label: 'AutoMod', value: 'automod', description: 'Antispam, enlaces, invitaciones y filtros', emoji: '🤖' },
  { label: 'Bienvenida y despedida', value: 'welcome', description: 'Canales, mensajes y tarjetas', emoji: '👋' },
  { label: 'Autoroles', value: 'autoroles', description: 'Roles automáticos y autoasignables', emoji: '🎭' },
  { label: 'Economía', value: 'economy-panel', description: 'Monedas, recompensas, tienda e inventario', emoji: '💰' },
  { label: 'Tickets', value: 'ticket-config', description: 'Configurar diseño, canales, roles y publicación', emoji: '🎫' },
  { label: 'Niveles y experiencia', value: 'levels-panel', description: 'Activar XP, configurar avisos y canal', emoji: '⭐' },
  { label: 'Sugerencias', value: 'suggestions-panel', description: 'Canal público, revisión y propuestas recientes', emoji: '💡' },
  { label: 'Automatizaciones', value: 'automatizaciones-panel', description: 'Crear y administrar respuestas automáticas', emoji: '⚙️' },
  { label: 'Invitaciones', value: 'invitaciones', description: 'Seguimiento, recompensas y ranking de referidos', emoji: '🔗' }
];

module.exports = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Abre el centro de paneles interactivos de ABG'),
  category: 'general',
  async execute(interaction) {
    if (!interaction.guild) {
      return interaction.reply({ content: 'Este panel solo está disponible dentro de un servidor.', flags: MessageFlags.Ephemeral });
    }
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('🎛️ ABG · Centro de control')
      .setDescription('Selecciona un módulo para abrir su panel interactivo. Cada módulo aplica sus propios permisos y validaciones antes de guardar cambios o ejecutar acciones.')
      .addFields(
        { name: '🛡️ Administración', value: 'Moderación y protección automática.', inline: true },
        { name: '👥 Comunidad', value: 'Bienvenidas y gestión de roles.', inline: true },
        { name: '🎟️ Servicios', value: 'Economía y soporte mediante tickets.', inline: true }
      )
      .setImage('attachment://abg-panel-banner.png')
      .setFooter({ text: 'ABG · Panel central · Los cambios se guardan en el servidor correspondiente' });
    const menu = new StringSelectMenuBuilder()
      .setCustomId('hub:open')
      .setPlaceholder('Selecciona el panel que quieres abrir…')
      .addOptions(PANELS.map(p => ({ label: p.label, value: p.value, description: p.description, emoji: p.emoji })));
    const refresh = new ButtonBuilder().setCustomId('hub:refresh').setLabel('Actualizar panel').setEmoji('🔄').setStyle(ButtonStyle.Secondary);
    return interaction.reply({ embeds: [embed], files: [new AttachmentBuilder(path.resolve(__dirname, '../../../assets/abg-panel-banner.png'), { name: 'abg-panel-banner.png' })], components: [new ActionRowBuilder().addComponents(menu), new ActionRowBuilder().addComponents(refresh)], flags: MessageFlags.Ephemeral });
  }
};
