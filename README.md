# Quiet Chat

A lightweight two-person room chat. One person creates a room and shares the code; the other enters the same code and joins.

## Requirements
- Node.js 18 or newer
- Internet access for the Google Fonts stylesheet (the app still works without it)

## Run locally
```bash
npm install
npm start
```
Open http://localhost:3000 in your browser. To test two people on one computer, open a normal window and a private/incognito window.

## Put it online
Deploy this folder to a Node.js hosting service that supports long-lived WebSocket connections (for example, Render, Railway, or a VPS). Set the start command to `npm start`. The host should provide a `PORT` environment variable. Share the deployed HTTPS URL with your friend.

## Notes
- Rooms allow up to two connected people.
- Room codes are temporary and disappear after everyone leaves or disconnects.
- Messages are relayed live and are not stored in a database. This is not end-to-end encrypted; use HTTPS hosting and do not share sensitive information.
- For a production public service, add persistent room lifecycle management, stronger abuse protection, monitoring, and an explicit privacy policy.
