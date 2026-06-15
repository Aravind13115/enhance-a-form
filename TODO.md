# TODO

- [ ] Add TypeScript + Prisma project scaffold
- [ ] Update package.json scripts and dependencies
- [ ] Add Prisma schema for PostgreSQL auth (User with passwordHash)
- [ ] Implement POST /api/v1/auth/gate-login with:
  - [ ] Joi input validation
  - [ ] base64 decode
  - [ ] node-forge RSA private key decryption (env)
  - [ ] Joi validation of decrypted payload
  - [ ] Prisma user lookup
  - [ ] bcrypt compare (salt factor 12 used on initial user creation)
  - [ ] Error boundaries + consistent JSON errors
- [ ] Add rate limiting middleware on gate-login
- [ ] Implement Express app in TypeScript and keep serving existing frontend
- [ ] Keep existing stats endpoints working
- [ ] Add minimal health endpoint
- [ ] Run build/start and verify endpoint manually

# DEVHQAuthenticate (UI-only gate)

- [x] Add auth gate screen to `index.html` (over existing menu)
- [x] Add client-side unlock flow in `script.js`
- [x] Remember unlock state in `sessionStorage` (no backend)
- [x] Ensure menu/game cannot be used until unlocked

# Login screen redesign (Welcome Back)
- [ ] Update `index.html` auth gate markup (Welcome Back + Google/Microsoft/Guest buttons)
- [ ] Update `auth.css` for modern centered card + high-fidelity logos + polished states
- [ ] Update `style.css` / auth background to match muted blue/white abstract gradient (without affecting game)
- [ ] Update `script.js` if needed so Guest unlocks reliably
- [ ] Run `npm start` and visually verify

