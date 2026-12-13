module.exports = async req => {
  const { SUPABASE_URL: url, SUPABASE_KEY: key } = process.env;
  const auth = req.headers.authorization;
  if (!url || !key || !auth) return null;
  const r = await fetch(url + '/auth/v1/user', { headers: { apikey: key, Authorization: auth } });
  return r.ok ? r.json() : null;
};
