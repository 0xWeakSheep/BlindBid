// Original high-DPI canvas artwork in a 550 × 370 design space.
export function draw(c) {
  c.scale(2, 2)
  const pi = Math.PI
  const grad = (x, y, u, v, colors) => {
    const g = c.createLinearGradient(x, y, u, v)
    colors.forEach((col, i) => g.addColorStop(i / (colors.length - 1), col))
    return g
  }
  function oval(x, y, w, h, color, stroke = false, width = 1) {
    c.beginPath()
    c.ellipse(x, y, w, h, 0, 0, pi * 2)
    if (stroke) {
      c.strokeStyle = color
      c.lineWidth = width
      c.stroke()
    } else {
      c.fillStyle = color
      c.fill()
    }
  }
  function poly(color, ...pts) {
    c.beginPath()
    pts.forEach(([x, y]) => c.lineTo(x, y))
    c.closePath()
    c.fillStyle = color
    c.fill()
  }
  function rect(x, y, w, h, r, color) {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(x, y, w, h, r)
    c.fill()
  }
  let seed = 36
  function rnd() {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647
  }
  function star(x, y, r, col) {
    c.fillStyle = col
    c.beginPath()
    c.moveTo(x, y - r)
    c.quadraticCurveTo(x, y, x + r * 0.72, y)
    c.quadraticCurveTo(x, y, x, y + r)
    c.quadraticCurveTo(x, y, x - r * 0.72, y)
    c.quadraticCurveTo(x, y, x, y - r)
    c.fill()
  }
  c.save()
  c.translate(277, 193)
  c.rotate(-0.22)
  for (let j = 0; j < 10; j++) oval(0, 0, 180 + j * 28, 133 + j * 17, '#ffdba734', true)
  function ticket(x, y, angle, col, mark, ink) {
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.shadowColor = '#36160877'
    c.shadowBlur = 36
    c.shadowOffsetY = 16
    rect(-100, -130, 200, 260, 15, col)
    c.shadowColor = 'transparent'
    c.strokeStyle = ink
    c.lineWidth = 1.4
    c.setLineDash([5, 5])
    c.beginPath()
    c.moveTo(-98, 63)
    c.lineTo(98, 63)
    c.stroke()
    c.fillStyle = ink
    c.font = 'bold 13px Menlo'
    c.fillText('SEALED BID', -79, -97)
    c.font = 'bold 121px Georgia'
    c.fillText(mark, -64, 29)
    for (let j = 0; j < 53; j++) rect(-78 + j * 3, 83, rnd() * 2.3, 26, 0, ink)
    c.restore()
  }
  ticket(-103, 2, -0.15, '#e88c55', '03', '#612714')
  ticket(110, 26, 0.63, '#22251f', '02', '#f7b875')
  ticket(0, -3, 0.23, grad(0, -130, 0, 130, ['#fff5d2', '#ffd999']), '01', '#552817')
  c.restore()
  star(61, 131, 19, '#fff1c7')
  star(444, 37, 25, '#fff1c7')
}
