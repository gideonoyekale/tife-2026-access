# TiFe '26 Access

Wedding access-card desk for Timileyin Christianah & Feranmi Gideon.

Guests who cannot receive a physical card before the day use a temporary online pass with a 4-digit code and QR. Gate staff confirm the guest, hand over the printed card, and mark **access card given**. After that, the online code is closed.

## Run locally

```bash
npm install
npm run dev
```

The app is connected to the Firebase project `tife2026access`. The first staff sign-in creates the first admin. That admin can add more admins and gate staff.

Local preview accounts from earlier testing do not exist in Firebase.

## Firebase

- Authentication: Email/Password
- Firestore rules: `firestore.rules`
- Storage rules: `storage.rules`

## Guest Excel columns

`name, phone, location, photo, type, count, accessCardGiven`

- `type`: `individual` or `group`
- `count`: `1` for individuals; number of cards for a group leader
- Access codes and QR codes are generated automatically and cannot be edited

## Hosting

GitHub Pages: push to `main` and enable Pages with GitHub Actions.

Firebase Hosting:

```bash
npm run build
npx firebase deploy
```

## Day-of flow

1. Guest opens the pass with phone or code.
2. Gate staff scan the QR or type the 4-digit code.
3. Staff give the physical card, or all group cards to the leader.
4. The record moves to **Card given**, and the online code stops working.
