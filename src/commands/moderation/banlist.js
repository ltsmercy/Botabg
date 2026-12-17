const { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder,MessageFlags} = require('discord.js');
const { canModerate } = require('../../modules/moderation/guards');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('banlist')
    .setDescription('Muestra los usuarios baneados del servidor')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  async execute(interaction) {
    const denied = await canModerate(interaction, null, 'ban');
    if (denied) return interaction.reply({ content: denied, flags: MessageFlags.Ephemeral });
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const bans = await interaction.guild.bans.fetch();
      if (!bans.size) return interaction.editReply({ content: '🛡️ No hay usuarios baneados en este servidor.' });
      const entries = [...bans.values()].sort((a, b) => a.user.username.localeCompare(b.user.username));
      const pageSize = 15;
      const pages = Math.ceil(entries.length / pageSize);
      const lines = entries.slice(0, pageSize).map((ban, index) => {
        const reason = (ban.reason || 'Sin motivo registrado').replace(/[\r\n]/g, ' ').slice(0, 120);
        return `**${index + 1}. ${ban.user.tag}**\n\`${ban.user.id}\` · ${reason}`;
      });
      const embed = new EmbedBuilder().setColor(0xED4245).setTitle(`🔨 Lista de baneados · ${bans.size}`)
        .setDescription(lines.join('\n\n'))
        .setFooter({ text: pages > 1 ? `Página 1/${pages} · Mostrando los primeros ${pageSize}` : `${bans.size} usuario(s)` });
      if (entries.length > pageSize) embed.addFields({ name: 'Nota', value: `Hay ${entries.length - pageSize} baneado(s) más. Usa la lista de baneos de Discord para consultar el resto.` });
      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('[ABG:banlist]', error);
      return interaction.editReply({ content: 'No se pudo consultar la lista. Comprueba que el bot tenga Ban Members.' });
    }
  }
};
