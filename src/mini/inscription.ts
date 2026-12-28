// Keep both halves in reading order. The plane itself faces into campus.
export function inscription(g: CanvasRenderingContext2D, w: number, h: number) {
  g.fillStyle = '#123c71';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.direction = 'rtl';
  g.font = 'bold ' + Math.round(0.64 * h) + 'px "Noto Naskh Arabic", "Urdu Typesetting", Arial, serif';
  g.fillText('نگہ بلند سخن دلنواز جاں پر سوز', w * 0.76, h * 0.47, w * 0.45);
  g.fillText('یہی ہے رخت سفر میرِ کارواں کے کیلئے', w * 0.253, h * 0.47, w * 0.476);
  g.translate(w * 0.51, h / 2);
  g.rotate(Math.PI / 4);
  g.fillStyle = '#b28239';
  g.fillRect(-0.086 * h, -0.086 * h, h * 0.172, h * 0.172);
}
