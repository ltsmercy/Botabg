const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,MessageFlags} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Configura el modo lento de un canal')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addIntegerOption(o => o.setName('segundos').setDescription('0 desactiva el modo lento; máximo 21600').setRequired(true).setMinValue(0).setMaxValue(21600))
    .addChannelOption(o => o.setName('canal').setDescription('Canal al que aplicar el modo lento').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Este comando solo funciona dentro de un servidor.', flags: MessageFlags.Ephemeral });
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: 'Necesitas el permiso **Gestionar canales**.', flags: MessageFlags.Ephemeral });
    const channel = interaction.options.getChannel('canal') || interaction.channel;
    if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) return interaction.reply({ content: 'Selecciona un canal de texto válido.', flags: MessageFlags.Ephemeral });
    if (!interaction.guild.members.me?.permissionsIn(channel).has(PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: 'No tengo permiso **Gestionar canales** en ese canal.', flags: MessageFlags.Ephemeral });
    const seconds = interaction.options.getInteger('segundos');
    try {
      await channel.setRateLimitPerUser(seconds, `Modo lento configurado por ${interaction.user.tag}`);
      const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('⏱️ Modo lento actualizado').setDescription(seconds === 0 ? `El modo lento se desactivó en ${channel}.` : `Ahora hay que esperar **${seconds} segundos** entre mensajes en ${channel}.`).setFooter({ text: `Configurado por ${interaction.user.tag}` }).setTimestamp();
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[slowmode]', error);
      return interaction.reply({ content: 'No pude cambiar el modo lento. Comprueba mis permisos.', flags: MessageFlags.Ephemeral });
    }
  }
};
