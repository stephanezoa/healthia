from marshmallow import Schema, fields, validate

class UserLoginSchema(Schema):
    username = fields.Str(required=True, validate=validate.Length(min=3, max=100))
    password = fields.Str(required=True, validate=validate.Length(min=6))


class UserRegisterSchema(Schema):
    username = fields.Str(required=True, validate=validate.Length(min=3, max=100))
    email = fields.Email(required=True)
    password = fields.Str(required=True, validate=validate.Length(min=6))
    role_id = fields.Int(required=True)


class AppointmentCreateSchema(Schema):
    patient_id = fields.Int(required=True)
    medecin_id = fields.Int(required=True)
    appointment_date = fields.DateTime(required=True) # ISO format string parsing
    reason = fields.Str(validate=validate.Length(max=255))


class PrescriptionItemSchema(Schema):
    drug_name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    dosage = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    duration = fields.Str(required=True, validate=validate.Length(min=1, max=50))


class PrescriptionCreateSchema(Schema):
    consultation_id = fields.Int(required=True)
    items = fields.List(fields.Nested(PrescriptionItemSchema), required=True, validate=validate.Length(min=1))
