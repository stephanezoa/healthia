# app/blueprints/rdv/schemas.py
from marshmallow import Schema, fields, validate

class CreateAppointmentSchema(Schema):
    patient_id = fields.Int(required=True, validate=validate.Range(min=1))
    medecin_id = fields.Int(required=True, validate=validate.Range(min=1))
    appointment_date = fields.DateTime(required=True)
    reason = fields.Str(required=False, load_default="")
