import base64
import json
import logging

logger = logging.getLogger(__name__)

def decode_nfc_payload(payload_b64):
    """
    Decode and verify the payload read from a physical NFC card.
    The payload is expected to be a Base64 encoded JSON string containing:
    - uid: The unique NFC chip ID.
    - patient_id: Linked database user ID.
    - timestamp: NFC write date.
    - signature: HMAC or asymmetric signature matching the payload.
    """
    try:
        raw_bytes = base64.b64decode(payload_b64.strip())
        payload_str = raw_bytes.decode('utf-8')
        data = json.loads(payload_str)
        
        # Perform basic validation
        if not data.get('uid') or not data.get('patient_id'):
            logger.warning("NFC Payload missing mandatory keys 'uid' or 'patient_id'")
            return None
            
        # In a real system, we'd verify a cryptographic signature here
        # e.g. using cryptography library to verify with card's public key
        
        return data
    except Exception as e:
        logger.error(f"Error parsing NFC payload: {str(e)}")
        return None

def encode_nfc_payload(uid, patient_id):
    """
    Utility helper to generate a valid mock NFC payload string.
    """
    data = {
        "uid": uid,
        "patient_id": patient_id,
        "issued_by": "MEDECINE_HQ",
        "version": "1.0"
    }
    payload_str = json.dumps(data)
    return base64.b64encode(payload_str.encode('utf-8')).decode('utf-8')
