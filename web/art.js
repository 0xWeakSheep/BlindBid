// Backlit fabric motes drift across the bust, with a moving specular line along the silk.
export function ambience({ c, t, dots, px, py, cursor, glow, tau }) {
  for (const [a, b, d, k] of dots.slice(0, 92)) {
    const y = (b * 934 + t * (9 + 23 * d)) % 943
    const x = a * 1650 + 80 * Math.sin(t * 0.14 + k * 35) + px * d * 86 + 35
    c.save()
    c.translate(x, y + py * 50 * d)
    c.rotate(k * 12 + t * 0.44)
    c.globalAlpha = 0.18 + 0.44 * Math.sin(t * 0.6 + b * 20) ** 2
    c.fillStyle = k < 0.8 ? '#ffd6a0' : '#d82835'
    c.beginPath()
    c.ellipse(0, 0, d * (k < 0.8 ? 2.6 : 9) + 0.3, d * 1.55 + 0.3, 0, 0, tau)
    c.fill()
    c.restore()
  }
  c.globalCompositeOperation = 'screen'
  const f = (t * 0.104) % 1
  c.globalAlpha = Math.sin(f * Math.PI) ** 3
  glow(840 + f * 572, 298 - Math.sin(f * Math.PI) * 64, 110, '#ff68463b', 0.34)
  c.globalAlpha = 1
  glow(700 + Math.sin(t * 0.4) * 240, 680, 480, '#e3342619')
  glow(cursor.x, cursor.y, 260, '#ffd7ab1a')
}
