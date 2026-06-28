import base64
import os
from flask import current_app
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

def _get_key():
    """Retrieve encryption key from app config and decode it."""
    # Retrieve key from config. Base64 encoded key (32 bytes).
    key_b64 = current_app.config.get(
        'ENCRYPTION_KEY', 
        't-K8sW-5zK09pL6tV8e_5y_pA6sL4x_4l-P9jL8nB7M='
    )
    return base64.urlsafe_b64decode(key_b64)

def encrypt_data(plaintext):
    """
    Encrypt a plaintext string using AES-256 GCM.
    Returns a base64 encoded string containing the nonce + ciphertext.
    """
    if not plaintext:
        return ""
    try:
        key = _get_key()
        aesgcm = AESGCM(key)
        # Generate random 12-byte initialization vector (nonce)
        nonce = os.urandom(12)
        
        ciphertext = aesgcm.encrypt(nonce, plaintext.encode('utf-8'), None)
        
        # Combine nonce and ciphertext, then base64 encode
        combined = nonce + ciphertext
        return base64.b64encode(combined).decode('utf-8')
    except Exception as e:
        raise ValueError(f"Encryption failed: {str(e)}")

def decrypt_data(ciphertext_b64):
    """
    Decrypt a base64 encoded ciphertext using AES-256 GCM.
    """
    if not ciphertext_b64:
        return ""
    try:
        key = _get_key()
        aesgcm = AESGCM(key)
        
        combined_data = base64.b64decode(ciphertext_b64.encode('utf-8'))
        
        # Nonce is 12 bytes
        nonce = combined_data[:12]
        ciphertext = combined_data[12:]
        
        decrypted = aesgcm.decrypt(nonce, ciphertext, None)
        return decrypted.decode('utf-8')
    except Exception as e:
        raise ValueError(f"Decryption failed: {str(e)}")
        
def generate_encryption_key():
    """Utility to generate a new base64 key for config file placement."""
    key = AESGCM.generate_key(bit_length=256)
    return base64.urlsafe_b64encode(key).decode('utf-8')
