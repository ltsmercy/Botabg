const { SlashCommandBuilder, EmbedBuilder, ChannelType } = require('discord.js');

const typeNames = {
  [ChannelType.GuildText]: 'Texto',
  [ChannelType.GuildVoice]: 'Voz',
  [ChannelType.GuildCategory]: 'Categoría',
  [ChannelType.GuildAnnouncement]: 'Anuncios',
  [ChannelType.AnnouncementThread]: 'Hilo de anuncios',
  [ChannelType.PublicThread]: 'Hilo público',
  [ChannelType.PrivateThread]: 'Hilo privado',
  [ChannelType.GuildStageVoice]: 'Escenario',
  [ChannelType.GuildForum]: 'Foro',
  [ChannelType.GuildMedia]: 'Medios'
};

module.exports = {
  data: new SlashCommandBuilder()
    .setName('channelinfo')
    .setDescription('Muestra información detallada de un canal')
    .addChannelOption(option => option.setName('canal').setDescription('Canal que quieres consultar').setRequired(false)),
  async execute(interaction) {
    const channel = interaction.options.getChannel('canal') || interaction.channel;
    const fields = [
      { name: '🆔 ID', value: `\`${channel.id}\``, inline: true },
      { name: '📂 Tipo', value: typeNames[channel.type] || 'Otro', inline: true },
      { name: '🔞 NSFW', value: channel.nsfw ? 'Sí' : 'No', inline: true },
      { name: '📅 Creado', value: `<t:${Math.floor(channel.createdTimestamp / 1000)}:F>`, inline: false }
    ];
    if ('parent' in channel && channel.parent) fields.push({ name: '📁 Categoría', value: channel.parent.name, inline: true });
    if ('topic' in channel && channel.topic) fields.push({ name: '📝 Tema', value: channel.topic.slice(0, 1024), inline: false });
    if ('rateLimitPerUser' in channel) fields.push({ name: '⏱️ Modo lento', value: `${channel.rateLimitPerUser || 0} segundos`, inline: true });
    if ('bitrate' in channel && channel.bitrate) fields.push({ name: '🔊 Bitrate', value: `${Math.round(channel.bitrate / 1000)} kbps`, inline: true });
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`📢 Información del canal: #${channel.name || 'sin-nombre'}`)
      .addFields(fields)
      .setFooter({ text: 'ABG • Información de canales' })
      .setTimestamp();
    return interaction.reply({ embeds: [embed] });
  }
};
