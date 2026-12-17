const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,MessageFlags} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Bloquea el envío de mensajes en un canal')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption(o => o.setName('canal').setDescription('Canal que deseas bloquear').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement))
    .addStringOption(o => o.setName('motivo').setDescription('Motivo del bloqueo').setMaxLength(500)),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Este comando solo funciona dentro de un servidor.', flags: MessageFlags.Ephemeral });
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: 'Necesitas el permiso **Gestionar canales**.', flags: MessageFlags.Ephemeral });
    const channel = interaction.options.getChannel('canal') || interaction.channel;
    if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) return interaction.reply({ content: 'Selecciona un canal de texto válido.', flags: MessageFlags.Ephemeral });
    const me = interaction.guild.members.me;
    if (!me?.permissionsIn(channel).has(PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: 'No tengo permiso para modificar los permisos de ese canal.', flags: MessageFlags.Ephemeral });
    try {
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }, { reason: interaction.options.getString('motivo') || `Bloqueado por ${interaction.user.tag}` });
      const embed = new EmbedBuilder().setColor(0xE74C3C).setTitle('🔒 Canal bloqueado').setDescription(`${channel} ya no permite enviar mensajes a @everyone.`).addFields({ name: 'Responsable', value: `${interaction.user}`, inline: true }, { name: 'Motivo', value: interaction.options.getString('motivo') || 'No especificado', inline: true }).setTimestamp();
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[lock]', error);
      return interaction.reply({ content: 'No pude bloquear el canal. Revisa la jerarquía y mis permisos.', flags: MessageFlags.Ephemeral });
    }
  }
};
