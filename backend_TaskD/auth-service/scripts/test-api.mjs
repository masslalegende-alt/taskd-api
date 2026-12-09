// Script de test automatique de l'API d'authentification (contrat v0.2, phase P1).
// Utilisation : le serveur tourne (pnpm run start:dev), puis dans un 2e terminal :
//   node scripts/test-api.mjs

const BASE = process.env.API_URL ?? 'http://localhost:3001/api/v1/auth';
const email = `test.${Date.now()}@example.com`;
const password = 'Motdepasse2026';

const validBody = {
  last_name: 'Houngbo',
  first_name: 'Aïcha Marie',
  phone_number: '+2290197123456',
  email: `  ${email.toUpperCase()} `, // majuscules + espaces : doit être nettoyé
  profession: 'Développeuse front-end',
  password,
  role: 'collaborator',
  accept_cgu: true,
};

let passed = 0;
let failed = 0;

function check(name, ok, info = '') {
  if (ok) {
    passed++;
    console.log(`   ${name}`);
  } else {
    failed++;
    console.log(`   ${name} ${info}`);
  }
}

async function call(method, path, body, { contentType = 'application/json', cookie } = {}) {
  const headers = {};
  if (contentType) headers['Content-Type'] = contentType;
  if (cookie) headers['Cookie'] = cookie;
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    /* corps non JSON */
  }
  const setCookie = res.headers.get('set-cookie') ?? '';
  return {
    status: res.status,
    data,
    text,
    setCookie,
    cookie: setCookie.split(';')[0],
    contentType: res.headers.get('content-type') ?? '',
    cacheControl: res.headers.get('cache-control') ?? '',
  };
}

async function main() {
  console.log(`\nTest de l'API sur ${BASE}\n`);

  console.log('1. Inscription valide');
  const r1 = await call('POST', '/register', validBody);
  check('statut 201', r1.status === 201, `(reçu ${r1.status}) ${r1.text}`);
  check('email en minuscules et sans espaces', r1.data?.email === email.toLowerCase(), `(reçu ${r1.data?.email})`);
  check('role = collaborator et profile_completed = false', r1.data?.roles?.includes('collaborator') && r1.data?.profile_completed === false);
  check('aucun mot de passe ni hash dans la réponse', !/password|hash/i.test(r1.text));
  const sc = r1.setCookie.toLowerCase();
  check('cookie taskd_session posé', sc.includes('taskd_session='));
  check('cookie HttpOnly, Secure, SameSite=Lax, 7 jours', sc.includes('httponly') && sc.includes('secure') && sc.includes('samesite=lax') && sc.includes('max-age=604800'), `(reçu : ${r1.setCookie})`);
  check('Cache-Control: no-store', r1.cacheControl.includes('no-store'), `(reçu : ${r1.cacheControl})`);
  const sessionCookie = r1.cookie;

  console.log('\n2. Même email une 2e fois (casse différente)');
  const r2 = await call('POST', '/register', { ...validBody, email });
  check('statut 409', r2.status === 409, `(reçu ${r2.status})`);
  check('type email-already-used', r2.data?.type?.endsWith('/email-already-used'));
  check('Content-Type application/problem+json', r2.contentType.includes('application/problem+json'), `(reçu : ${r2.contentType})`);
  check('champs type, title, status, detail, instance, correlationId', ['type', 'title', 'status', 'detail', 'instance', 'correlationId'].every((k) => r2.data?.[k] !== undefined));

  console.log('\n3. Données invalides');
  const r3 = await call('POST', '/register', {
    last_name: 'H',
    first_name: 'Aïcha',
    phone_number: '0197123456',
    email: 'pas-un-email',
    profession: 'Dev',
    password: 'abc',
    role: 'admin',
    accept_cgu: false,
  });
  check('statut 422', r3.status === 422, `(reçu ${r3.status})`);
  check('type validation-error', r3.data?.type?.endsWith('/validation-error'));
  const fields = (r3.data?.error?.details ?? []).map((e) => e.field);
  check('erreurs sur last_name, phone_number, email, password, role, accept_cgu', ['last_name', 'phone_number', 'email', 'password', 'role', 'accept_cgu'].every((f) => fields.includes(f)), `(champs en erreur : ${fields.join(', ')})`);
  check('une seule erreur par champ', new Set(fields).size === fields.length);

  console.log('\n4. Champ inconnu (id) dans le corps');
  const r4 = await call('POST', '/register', { ...validBody, email: `autre.${email}`, id: 1 });
  check('statut 400', r4.status === 400, `(reçu ${r4.status})`);

  console.log('\n5. Mauvais Content-Type');
  const r5 = await call('POST', '/register', 'texte', { contentType: 'text/plain' });
  check('statut 415', r5.status === 415, `(reçu ${r5.status})`);

  console.log('\n6. Connexion : mauvais mot de passe puis email inconnu');
  const r6a = await call('POST', '/login', { identifier: email, password: 'Mauvais1234' });
  const r6b = await call('POST', '/login', { identifier: 'inconnu@example.com', password: 'Mauvais1234' });
  check('statut 401 (mauvais mot de passe)', r6a.status === 401, `(reçu ${r6a.status})`);
  check('statut 401 (email inconnu)', r6b.status === 401, `(reçu ${r6b.status})`);
  check('même type, titre et détail dans les deux cas', r6a.data?.type === r6b.data?.type && r6a.data?.title === r6b.data?.title && r6a.data?.detail === r6b.data?.detail);
  check('titre « Identifiants incorrects »', r6a.data?.title === 'Identifiants incorrects', `(reçu : ${r6a.data?.title})`);

  console.log('\n7. Connexion valide (email écrit en majuscules)');
  const r7 = await call('POST', '/login', { identifier: email.toUpperCase(), password });
  check('statut 200', r7.status === 200, `(reçu ${r7.status}) ${r7.text}`);
  check('cookie de session posé', r7.setCookie.toLowerCase().includes('taskd_session='));
  const loginCookie = r7.cookie;

  console.log('\n8. Session : /me');
  const r8a = await call('GET', '/me', undefined, { contentType: null });
  check('sans cookie : 401', r8a.status === 401, `(reçu ${r8a.status})`);
  const r8b = await call('GET', '/me', undefined, { contentType: null, cookie: loginCookie });
  check('avec cookie : 200', r8b.status === 200, `(reçu ${r8b.status})`);
  check('email de la session correcte', r8b.data?.email === email.toLowerCase());

  console.log('\n9. Déconnexion');
  const r9 = await call('POST', '/logout', undefined, { contentType: null, cookie: loginCookie });
  check('logout : 204', r9.status === 204, `(reçu ${r9.status})`);
  check('cookie effacé (Max-Age=0)', r9.setCookie.toLowerCase().includes('max-age=0'), `(reçu : ${r9.setCookie})`);
  const r9b = await call('GET', '/me', undefined, { contentType: null, cookie: loginCookie });
  check('ancien cookie refusé : 401', r9b.status === 401, `(reçu ${r9b.status})`);
  const r9c = await call('GET', '/me', undefined, { contentType: null, cookie: sessionCookie });
  check('cookie de l\'inscription (autre session) toujours valide : 200', r9c.status === 200, `(reçu ${r9c.status})`);

  console.log(`\nRésultat : ${passed} réussis, ${failed} échoués.\n`);
  process.exit(failed === 0 ? 0 : 1);
}

main().catch((error) => {
  console.error("\nImpossible de joindre l'API. Le serveur tourne-t-il (pnpm run start:dev) ?");
  console.error(error.message);
  process.exit(1);
});
