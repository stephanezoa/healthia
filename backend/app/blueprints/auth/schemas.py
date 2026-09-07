# app/blueprints/auth/schemas.py
from marshmallow import Schema, fields, validate, validates, ValidationError
import re


class LoginSchema(Schema):
    email    = fields.Email(required=True, error_messages={'required': 'Email requis'})
    password = fields.Str(required=True, load_only=True,
                          validate=validate.Length(min=8, error='Mot de passe : 8 caractères minimum'))


class NFCAuthSchema(Schema):
    uid_nfc    = fields.Str(required=True, validate=validate.Length(min=4, max=100))
    pin        = fields.Str(required=False, load_only=True)  # PIN optionnel


class QRAuthSchema(Schema):
    qr_token = fields.Str(required=True, validate=validate.Length(min=10))


class ChangePasswordSchema(Schema):
    ancien_password   = fields.Str(required=True, load_only=True)
    nouveau_password  = fields.Str(required=True, load_only=True,
                                   validate=validate.Length(min=8))
    confirmation      = fields.Str(required=True, load_only=True)


class CreateUserSchema(Schema):
    nom              = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    prenom           = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    email            = fields.Email(required=True)
    password         = fields.Str(required=True, load_only=True,
                                  validate=validate.Length(min=8))
    role             = fields.Str(required=True,
                                  validate=validate.OneOf(
                                      ['medecin', 'infirmier', 'pharmacien', 'admin', 'patient'],
                                      error='Rôle invalide'
                                  ))
    etablissement_id = fields.Int(required=False, allow_none=True)
    specialite       = fields.Str(required=False, allow_none=True)
    telephone        = fields.Str(required=False)

    @validates('telephone')
    def validate_telephone(self, value):
        """Valide un numéro camerounais : 6XXXXXXXX ou +2376XXXXXXXX."""
        if value and not re.match(r'^(\+237)?6[5-9]\d{7}$', value):
            raise ValidationError('Numéro de téléphone camerounais invalide')


class CreateCarteSchema(Schema):
    patient_id      = fields.Int(required=True)
    uid_nfc         = fields.Str(required=True, validate=validate.Length(min=4, max=100))
    duree_validite_ans = fields.Int(load_default=3, validate=validate.Range(min=1, max=10))


class RevoquerCarteSchema(Schema):
    motif = fields.Str(required=True, validate=validate.Length(min=5, max=200))


class UpdateCarteSchema(Schema):
    uid_nfc         = fields.Str(required=False, validate=validate.Length(min=4, max=100))
    statut          = fields.Str(required=False, validate=validate.OneOf(['ACTIVE', 'REVOQUEE', 'EXPIREE', 'PERDUE']))
    date_expiration = fields.DateTime(required=False)


class RegisterSchema(Schema):
    """Schéma d'inscription publique (rôle patient par défaut)."""
    nom       = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    prenom    = fields.Str(required=True, validate=validate.Length(min=2, max=100))
    email     = fields.Email(required=True)
    password  = fields.Str(required=True, load_only=True, validate=validate.Length(min=8))
    telephone = fields.Str(required=False, allow_none=True)
    role      = fields.Str(load_default='patient',
                            validate=validate.OneOf(
                                ['patient', 'medecin', 'infirmier', 'pharmacien', 'admin'],
                                error='Rôle invalide'
                            ))


class UpdateProfileSchema(Schema):
    """Schéma de mise à jour du profil connecté."""
    nom        = fields.Str(required=False, validate=validate.Length(min=2, max=100))
    prenom     = fields.Str(required=False, validate=validate.Length(min=2, max=100))
    telephone  = fields.Str(required=False, allow_none=True)
    specialite = fields.Str(required=False, allow_none=True)
