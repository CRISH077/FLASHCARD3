/**
 * The OpenRouter API key is stored locally only. We encrypt it at rest in
 * IndexedDB using AES-GCM via the browser's native Web Crypto API.
 *
 * Important honesty note for the user: this protects the key from casual
 * inspection of the IndexedDB contents (e.g. browser devtools snapshots,
 * accidental backup file leaks) but the decryption key itself is derived
 * and stored on-device too, since there is no server and no user password
 * in this app's design. This is "encrypted at rest," not "secret from
 * someone with full access to this device." True secret-proof storage
 * would require a user-supplied passphrase, which this app does not
 * currently prompt for.
 */

const STORAGE_KEY_NAME = "krish-flashcards-wrapping-key";

async function getOrCreateWrappingKey(): Promise<CryptoKey> {
  const stored = localStorage.getItem(STORAGE_KEY_NAME);
  if (stored) {
    const raw = base64ToBytes(stored);
    return crypto.subtle.importKey(
      "raw",
      raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer,
      "AES-GCM",
      false,
      ["encrypt", "decrypt"]
    );
  }

  const key = await crypto.subtle.generateKey(
    { name: "AES-GCM", length: 256 },
    true,
    ["encrypt", "decrypt"]
  );
  const exported = await crypto.subtle.exportKey("raw", key);
  localStorage.setItem(STORAGE_KEY_NAME, bytesToBase64(new Uint8Array(exported)));
  return key;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export async function encryptApiKey(plainKey: string): Promise<string> {
  const key = await getOrCreateWrappingKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plainKey);
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv },
    key,
    encoded
  );
  const combined = new Uint8Array(iv.length + ciphertext.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(ciphertext), iv.length);
  return bytesToBase64(combined);
}

export async function decryptApiKey(encrypted: string): Promise<string> {
  const key = await getOrCreateWrappingKey();
  const combined = base64ToBytes(encrypted);
  const iv = combined.slice(0, 12);
  const ciphertext = combined.slice(12);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv },
    key,
    ciphertext
  );
  return new TextDecoder().decode(plaintext);
}
