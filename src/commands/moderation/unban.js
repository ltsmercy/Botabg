const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,MessageFlags} = require('discord.js');
const { canModerate } = require('../../modules/moderation/guards');
const { createCase } = require('../../modules/moderation/actions');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unban')
    .setDescription('Retira el veto a un usuario')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addStringOption(option => option.setName('usuario_id').setDescription('ID de Discord del usuario baneado').setRequired(true))
    .addStringOption(option => option.setName('motivo').setDescription('Motivo para retirar el veto')),
  async execute(interaction) {
    const denied = await canModerate(interaction, null, 'ban');
    if (denied) return interaction.reply({ content: denied, flags: MessageFlags.Ephemeral });

    const userId = interaction.options.getString('usuario_id', true).trim();
    if (!/^\d{17,20}$/.test(userId)) {
      return interaction.reply({ content: 'El ID no tiene un formato válido. Copia el ID numérico de Discord.', flags: MessageFlags.Ephemeral });
    }
    const reason = interaction.options.getString('motivo') || 'Sin motivo especificado';
    try {
      const ban = await interaction.guild.bans.fetch(userId).catch(() => null);
      if (!ban) return interaction.reply({ content: 'Ese usuario no aparece en la lista de baneados de este servidor.', flags: MessageFlags.Ephemeral });
      await interaction.guild.members.unban(userId, reason);
      const entry = await createCase(interaction, {
        targetId: userId,
        action: 'unban',
        reason,
        active: false,
        metadata: { username: ban.user.tag }
      });
      const embed = new EmbedBuilder().setColor(0x57F287).setTitle('🔓 Veto retirado')
        .setDescription(`**${ban.user.tag}** puede volver a unirse al servidor.`)
        .addFields({ name: 'Usuario', value: `${ban.user.tag}\n\`${userId}\`` },
          { name: 'Motivo', value: reason },
          { name: 'Caso', value: `#${entry.caseId}`, inline: true })
        .setTimestamp();
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[ABG:unban]', error);
      return interaction.reply({ content: 'No se pudo retirar el veto. Comprueba que el bot tenga Ban Members.', flags: MessageFlags.Ephemeral });
    }
  }
};
