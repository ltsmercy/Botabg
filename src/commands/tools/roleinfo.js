const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('roleinfo')
    .setDescription('Muestra información detallada de un rol')
    .addRoleOption(option => option.setName('rol').setDescription('Rol que quieres consultar').setRequired(true)),
  async execute(interaction) {
    const role = interaction.options.getRole('rol', true);
    const members = role.members;
    const embed = new EmbedBuilder()
      .setColor(role.color || 0x5865F2)
      .setTitle(`🎭 Información del rol: ${role.name}`)
      .addFields(
        { name: '🆔 ID', value: `\`${role.id}\``, inline: true },
        { name: '👥 Miembros', value: members.size.toLocaleString('es-CL'), inline: true },
        { name: '📍 Posición', value: String(role.position), inline: true },
        { name: '🎨 Color', value: role.hexColor.toUpperCase(), inline: true },
        { name: '🔐 Mencionable', value: role.mentionable ? 'Sí' : 'No', inline: true },
        { name: '📌 Separado', value: role.hoist ? 'Sí' : 'No', inline: true },
        { name: '⚙️ Administrador', value: role.permissions.has('Administrator') ? 'Sí' : 'No', inline: true },
        { name: '📅 Creado', value: `<t:${Math.floor(role.createdTimestamp / 1000)}:F>`, inline: false }
      )
      .setFooter({ text: 'ABG • Información de roles' })
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }
};
