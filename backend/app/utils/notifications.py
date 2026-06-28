import requests
import logging
from flask import current_app

logger = logging.getLogger(__name__)

def send_sms_notification(recipient, message):
    """
    Send SMS notification utilizing the Nexah API service.
    """
    # Load configuration
    try:
        api_key = current_app.config.get('NEXAH_API_KEY')
        sender_id = current_app.config.get('NEXAH_SENDER_ID')
    except RuntimeError:
        # Fallback if outside app context (e.g. basic script run)
        api_key = "fallback_key"
        sender_id = "MEDECINE"
        
    logger.info(f"Sending SMS to {recipient} via Nexah (Sender: {sender_id}): {message}")
    
    # Mock Nexah REST API Endpoint request
    url = "https://api.nexah.net/v1/sms/send"
    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json"
    }
    payload = {
        "sender": sender_id,
        "recipient": recipient,
        "message": message
    }
    
    # In production, make the request:
    # try:
    #     response = requests.post(url, json=payload, headers=headers, timeout=10)
    #     response.raise_for_status()
    #     return True
    # except Exception as e:
    #     logger.error(f"Failed to send SMS to {recipient}: {str(e)}")
    #     return False
    
    return True


def send_whatsapp_message(recipient, message):
    """
    Send WhatsApp notification using Meta API or an aggregator.
    """
    logger.info(f"Sending WhatsApp notification to {recipient}: {message}")
    # Mocking Whatsapp API invocation
    return True


def send_push_notification(user_id, title, body):
    """
    Send Mobile App push notification (Firebase Cloud Messaging - FCM).
    """
    logger.info(f"Sending FCM Push to User {user_id} - Title: {title}, Body: {body}")
    # Mocking FCM request
    return True
