/**
 * Shared Crypto Utilities - Platform-agnostic crypto operations
 * 
 * @module shared/crypto
 */

export {
  bufferToBase64,
  base64ToBuffer,
  bufferToHex,
  hexToBuffer,
  deriveKeyFromSecret,
  encryptAESGCM,
  decryptAESGCM,
  sha256Hex,
  type EncryptedData,
} from './aes';