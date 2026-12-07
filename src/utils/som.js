// Sons curtos sintetizados na hora (Web Audio): nada para baixar.
// O navegador só libera áudio depois do primeiro toque/clique na página; antes disso fica mudo.
let ctx

function tom(de, ate, dur, volume, tipo = 'sine') {
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') ctx.resume()
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain()
  o.type = tipo
  o.frequency.setValueAtTime(de, t)
  o.frequency.exponentialRampToValueAtTime(ate, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(volume, t + 0.005)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(ctx.destination)
  o.start(t)
  o.stop(t + dur + 0.02)
}

const sons = {
  // clique seco de botão
  tap: () => { tom(2400, 1800, 0.03, 0.05, 'triangle'); tom(260, 180, 0.06, 0.06) },
  // bolha que sobe: o pulo do nome no carrossel
  pop: () => tom(240, 760, 0.09, 0.07),
}

export function tocar(nome) {
  try { sons[nome]() } catch { /* sem Web Audio: segue sem som */ }
}
