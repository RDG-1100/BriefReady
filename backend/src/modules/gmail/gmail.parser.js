import { convert } from "html-to-text";

export function parseEmailBody(message) {
  const rawBody = message.textBody || (message.htmlBody
    ? convert(message.htmlBody, { wordwrap: false })
    : "");
  const lines = rawBody.replace(/\r\n/g, "\n").split("\n");
  const cleaned = [];
  for (const line of lines) {
    if (/^\s*>/.test(line) || /^\s*On .+wrote:\s*$/i.test(line)) break;
    if (/^\s*--\s*$/.test(line) || /^\s*Sent from my (?:iPhone|iPad|Android)\s*$/i.test(line)) break;
    cleaned.push(line);
  }
  return cleaned.join("\n").trim();
}
