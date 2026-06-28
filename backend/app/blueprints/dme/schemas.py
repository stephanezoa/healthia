from marshmallow import Schema, fields, validate

class UpdatePatientProfilSchema(Schema):
    nom = fields.Str(required=False, validate=validate.Length(min=2, max=100))
    prenom = fields.Str(required=False, validate=validate.Length(min=2, max=100))
    email = fields.Email(required=False, allow_none=True)
    telephone = fields.Str(required=False, allow_none=True)


class CreateConsultationSchema(Schema):
    symptoms = fields.Str(required=True, validate=validate.Length(min=1))
    diagnosis = fields.Str(required=True, validate=validate.Length(min=1))
    notes = fields.Str(required=False, load_default="")


class CreatePrescriptionItemSchema(Schema):
    drug_name = fields.Str(required=True, validate=validate.Length(min=1, max=255))
    dosage = fields.Str(required=True, validate=validate.Length(min=1, max=100))
    duration = fields.Str(required=True, validate=validate.Length(min=1, max=50))


class CreatePrescriptionSchema(Schema):
    items = fields.List(fields.Nested(CreatePrescriptionItemSchema), required=True, validate=validate.Length(min=1))


class CreateExamenSchema(Schema):
    type_examen = fields.Str(required=True, validate=validate.Length(min=2, max=150))
    resultats = fields.Str(required=True, validate=validate.Length(min=1))
    prescrit_par = fields.Int(required=False, allow_none=True)
    effectue_par = fields.Int(required=False, allow_none=True)


class CreateConstantesSchema(Schema):
    tension_arterielle = fields.Str(required=False, allow_none=True, validate=validate.Length(max=20))
    temperature = fields.Float(required=False, allow_none=True, validate=validate.Range(min=30, max=45))
    pouls = fields.Int(required=False, allow_none=True, validate=validate.Range(min=20, max=300))
    poids = fields.Float(required=False, allow_none=True, validate=validate.Range(min=0, max=600))
    taille = fields.Float(required=False, allow_none=True, validate=validate.Range(min=0, max=300))
    sp_o2 = fields.Int(required=False, allow_none=True, validate=validate.Range(min=0, max=100))
