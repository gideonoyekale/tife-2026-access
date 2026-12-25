# TiFe '26 Access

Wedding access-card desk for Timileyin Christianah & Feranmi Gideon.

Guests who cannot receive a physical card before the day use a temporary online pass with a 4-digit code and QR. Each guest has one current access status: **none**, **digital**, or **physical**. Only guests without a physical card can collect the digital pass. If someone later receives the printed card, the physical card is the valid one and the online code is closed.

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

Guest photos and Firebase Storage are not used.

## Guest Excel columns

`name, phone, location, type, count, accessType`

- `type`: `individual` or `group`
- `count`: `1` for individuals; number of cards for a group leader
- `accessType`: `none`, `digital`, or `physical`
- Older sheets with `accessCardGiven` still upload: `true` becomes `physical`, `false` becomes `none`
- Access codes and QR codes are generated automatically and cannot be edited
- **Download Excel** saves the current guest list in this same format. Upload that file again to add new guests or update matching phone numbers. Existing access codes stay the same.

## Hosting

GitHub Pages: https://gideonoyekale.github.io/tife-2026-access/

## Day-of flow

1. Guests with status **none** still need a digital pass or a physical card.
2. A guest without a physical card opens the pass with phone or code, or staff send the card on WhatsApp. That marks them **digital**.
3. Gate staff scan the QR or type the 4-digit code.
4. Staff give the physical card, or all group cards to the leader.
5. The record moves to **physical**, and the online code stops working.
