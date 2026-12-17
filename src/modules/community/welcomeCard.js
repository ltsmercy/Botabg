const { createCanvas, loadImage } = require('@napi-rs/canvas');

function hexColor(value, fallback = '#5865F2') {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : fallback;
}

async function renderMemberCard(member, settings = {}, mode = 'welcome') {
  const width = 1200;
  const height = 420;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const fallback = mode === 'goodbye' ? '#747F8D' : '#5865F2';
  const accent = hexColor(settings.cardAccentColor, fallback);

  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#171923');
  gradient.addColorStop(1, '#292f45');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  if (settings.cardBackgroundUrl) {
    try {
      const background = await loadImage(settings.cardBackgroundUrl);
      const scale = Math.max(width / background.width, height / background.height);
      const sw = width / scale;
      const sh = height / scale;
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.drawImage(background, (background.width - sw) / 2, (background.height - sh) / 2, sw, sh, 0, 0, width, height);
      ctx.restore();
    } catch (error) {
      console.warn('[MemberCard] No se pudo cargar el fondo:', error.message);
    }
  }

  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 14, height);
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  ctx.fillRect(0, 0, width, height);

  const showAvatar = settings.cardShowAvatar !== false;
  if (showAvatar) {
    try {
      const avatar = await loadImage(member.user.displayAvatarURL({ extension: 'png', size: 256 }));
      const x = 105;
      const y = 95;
      const size = 230;
      ctx.save();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2 + 9, 0, Math.PI * 2);
      ctx.fillStyle = accent;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + size / 2, y + size / 2, size / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(avatar, x, y, size, size);
      ctx.restore();
    } catch (error) {
      console.warn('[MemberCard] No se pudo cargar el avatar:', error.message);
    }
  }

  const textX = showAvatar ? 405 : 105;
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 32px Arial';
  ctx.fillText(mode === 'goodbye' ? 'UN MIEMBRO NOS HA DEJADO' : '¡TENEMOS UN NUEVO MIEMBRO!', textX, 135);
  ctx.font = 'bold 62px Arial';
  const username = String(member.user.username || 'Miembro').slice(0, 24);
  ctx.fillText(username, textX, 220, width - textX - 70);
  ctx.fillStyle = '#D8DCE8';
  ctx.font = '28px Arial';
  const defaultSubtitle = mode === 'goodbye' ? '¡Esperamos verte pronto!' : `Bienvenido a ${member.guild.name}`;
  const subtitle = String(settings.cardSubtitle || defaultSubtitle).slice(0, 60);
  ctx.fillText(subtitle, textX, 285, width - textX - 70);
  ctx.fillStyle = accent;
  ctx.fillRect(textX, 330, 220, 7);
  ctx.fillStyle = '#D8DCE8';
  ctx.font = '22px Arial';
  ctx.fillText(`MIEMBROS: ${member.guild.memberCount}`, textX, 380);
  ctx.fillText(String(member.guild.name || 'Servidor').slice(0, 40), textX + 300, 380, width - textX - 370);

  return canvas.encode('png');
}

function renderWelcomeCard(member, settings = {}) {
  return renderMemberCard(member, settings, 'welcome');
}

function renderGoodbyeCard(member, settings = {}) {
  return renderMemberCard(member, settings, 'goodbye');
}

module.exports = { renderWelcomeCard, renderGoodbyeCard, renderMemberCard, hexColor };
