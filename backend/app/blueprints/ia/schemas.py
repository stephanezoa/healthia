# app/blueprints/ia/schemas.py
from marshmallow import Schema, fields, validate

class DrugInteractionsSchema(Schema):
    drugs = fields.List(fields.Str(), required=True, validate=validate.Length(min=1))

class AideDiagnosticSchema(Schema):
    symptoms = fields.Str(required=True, validate=validate.Length(min=1))
