const { RoomServiceClient } = require('livekit-server-sdk');

const utente = require('./_utente');

module.exports = async (req, res) => {
  const { LIVEKIT_URL: url, LIVEKIT_API_KEY: key, LIVEKIT_API_SECRET: secret } = process.env;
  res.setHeader('Cache-Control', 'no-store');
  try {
    const lk = new RoomServiceClient(url.replace('wss://', 'https://'), key, secret);
    const aperte = (await lk.listRooms()).map(r => {
      let m = {};
      try { m = JSON.parse(r.metadata); } catch (e) {}
      return { id: r.name, persone: r.numParticipants, ...m };
    }).filter(r => r.nome);
    if (req.method !== 'POST') return res.status(200).json(aperte);
    if (!(await utente(req))) return res.status(401).json({ errore: 'Devi accedere' });
    const pulito = v => String(v || '').trim().slice(0, 60);
    const b = req.body || {};
    const m = { nome: pulito(b.nome), cerco: pulito(b.cerco), sala: b.sala === 'english' ? 'english' : 'prove' };
    if (!m.nome) return res.status(400).json({ errore: 'Scrivi il nome della stanza' });
    if (aperte.length >= 20) return res.status(429).json({ errore: 'Troppe stanze aperte, riprova tra poco' });
    const id = crypto.randomUUID().slice(0, 18);
    await lk.createRoom({ name: id, maxParticipants: 2, emptyTimeout: 600, metadata: JSON.stringify(m) });
    res.status(200).json({ id });
  } catch (e) {
    res.status(500).json({ errore: 'LiveKit non risponde: controlla le chiavi' });
  }
};
