const fs = require('fs');

let s = fs.readFileSync('/data/proxy/server.js', 'utf8');
const oldSig = 'function sendSuccessfulResponse(res, data, isStream = false) {';
const newSig = "function sendSuccessfulResponse(res, data, isStream = false, tier = 'google-ai-studio') {";

if (s.includes(oldSig)) {
  s = s.replace(oldSig, newSig);
  fs.writeFileSync('/data/proxy/server.js', s);
  console.log('Fixed sendSuccessfulResponse signature parameter successfully.');
} else {
  console.log('Signature already patched or not matching old signature.');
}
