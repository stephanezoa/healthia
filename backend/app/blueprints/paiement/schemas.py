# app/blueprints/paiement/schemas.py
from marshmallow import Schema, fields, validate

class InitiatePaymentSchema(Schema):
    phone = fields.Str(required=True, validate=validate.Length(min=9, max=20))
    amount = fields.Float(required=True, validate=validate.Range(min=1.0))
    provider = fields.Str(required=True, validate=validate.OneOf(['mtn', 'orange']))
    description = fields.Str(required=False, load_default="")
