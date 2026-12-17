const { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder,MessageFlags} = require('discord.js');

module.exports = {
  data: new SlashCommandBuilder()
    .setName('unlock')
    .setDescription('Permite nuevamente enviar mensajes en un canal')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .addChannelOption(o => o.setName('canal').setDescription('Canal que deseas desbloquear').addChannelTypes(ChannelType.GuildText, ChannelType.GuildAnnouncement)),
  async execute(interaction) {
    if (!interaction.inGuild()) return interaction.reply({ content: 'Este comando solo funciona dentro de un servidor.', flags: MessageFlags.Ephemeral });
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: 'Necesitas el permiso **Gestionar canales**.', flags: MessageFlags.Ephemeral });
    const channel = interaction.options.getChannel('canal') || interaction.channel;
    if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(channel.type)) return interaction.reply({ content: 'Selecciona un canal de texto válido.', flags: MessageFlags.Ephemeral });
    const me = interaction.guild.members.me;
    if (!me?.permissionsIn(channel).has(PermissionFlagsBits.ManageRoles)) return interaction.reply({ content: 'No tengo permiso para modificar los permisos de ese canal.', flags: MessageFlags.Ephemeral });
    try {
      await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: null }, { reason: `Desbloqueado por ${interaction.user.tag}` });
      const embed = new EmbedBuilder().setColor(0x2ECC71).setTitle('🔓 Canal desbloqueado').setDescription(`${channel} vuelve a heredar el permiso de envío de mensajes de @everyone.`).setFooter({ text: `Acción realizada por ${interaction.user.tag}` }).setTimestamp();
      return interaction.reply({ embeds: [embed] });
    } catch (error) {
      console.error('[unlock]', error);
      return interaction.reply({ content: 'No pude desbloquear el canal. Revisa la jerarquía y mis permisos.', flags: MessageFlags.Ephemeral });
    }
  }
};
