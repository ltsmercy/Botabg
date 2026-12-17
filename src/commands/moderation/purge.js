const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,MessageFlags} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('purge')
    .setDescription('Elimina mensajes recientes de este canal')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .addIntegerOption(o => o.setName('cantidad').setDescription('Cantidad de mensajes (1 a 100)').setRequired(true).setMinValue(1).setMaxValue(100))
    .addUserOption(o => o.setName('usuario').setDescription('Limita la limpieza a un usuario')),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Este comando solo funciona dentro de un servidor.', flags: MessageFlags.Ephemeral });
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: 'Necesitas el permiso **Gestionar mensajes**.', flags: MessageFlags.Ephemeral });
    if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(interaction.channel.type)) return interaction.reply({ content: 'Usa este comando en un canal de texto.', flags: MessageFlags.Ephemeral });
    if (!interaction.guild.members.me?.permissionsIn(interaction.channel).has(PermissionFlagsBits.ManageMessages)) return interaction.reply({ content: 'No tengo permiso **Gestionar mensajes** en este canal.', flags: MessageFlags.Ephemeral });
    const amount = interaction.options.getInteger('cantidad');
    const user = interaction.options.getUser('usuario');
    await interaction.deferReply({ flags: MessageFlags.Ephemeral });
    try {
      const messages = await interaction.channel.messages.fetch({ limit: 100 });
      const selected = messages.filter(m => !user || m.author.id === user.id).first(amount);
      if (!selected.length) return interaction.editReply('No encontré mensajes que coincidan con el filtro.');
      const deleted = await interaction.channel.bulkDelete(selected, true);
      const embed = new EmbedBuilder().setColor(0x2ECC71).setTitle('🧹 Limpieza completada').setDescription(`Se eliminaron **${deleted.size}** mensajes${user ? ` de ${user}` : ''}.`).setFooter({ text: 'Discord no permite borrar mensajes con más de 14 días mediante esta función.' }).setTimestamp();
      return interaction.editReply({ embeds: [embed] });
    } catch (error) {
      console.error('[purge]', error);
      return interaction.editReply('No pude completar la limpieza. Revisa mis permisos e inténtalo nuevamente.');
    }
  }
};
