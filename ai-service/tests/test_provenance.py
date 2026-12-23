import datetime as dt
import io
import json

import c2pa
import pytest
from cryptography import x509
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.x509.oid import ExtendedKeyUsageOID, NameOID
from PIL import Image
from PIL.PngImagePlugin import PngInfo

from app.provenance import inspect


def jpeg(**save) -> bytes:
    out = io.BytesIO()
    Image.new("RGB", (64, 64), "teal").save(out, "JPEG", **save)
    return out.getvalue()


def test_plain_image_has_no_credentials_and_claims_nothing():
    r = inspect(jpeg(), "image/jpeg", "image")
    assert r["credentials"]["status"] == "absent"
    assert r["hints"][0]["title"] == "No origin clues found"


def test_generator_text_chunk_is_reported():
    info = PngInfo()
    info.add_text("parameters", "a portrait, Steps: 20, Sampler: Euler")
    out = io.BytesIO()
    Image.new("RGB", (64, 64)).save(out, "PNG", pnginfo=info)
    r = inspect(out.getvalue(), "image/png", "image")
    assert any(h["title"] == "Signs of an AI generation tool" for h in r["hints"])


def sign(data: bytes) -> bytes:
    """Sign with a throwaway chain generated for this test run."""
    now = dt.datetime.now(dt.timezone.utc)
    ca_key, key = ec.generate_private_key(ec.SECP256R1()), ec.generate_private_key(ec.SECP256R1())
    name = lambda cn: x509.Name([x509.NameAttribute(NameOID.ORGANIZATION_NAME, "Test Org"), x509.NameAttribute(NameOID.COMMON_NAME, cn)])
    usage = lambda **on: x509.KeyUsage(**{k: on.get(k, False) for k in ("digital_signature", "content_commitment", "key_encipherment", "data_encipherment", "key_agreement", "key_cert_sign", "crl_sign", "encipher_only", "decipher_only")})

    def cert(subject, public, extensions):
        b = x509.CertificateBuilder().subject_name(subject).issuer_name(name("Test CA")).public_key(public).serial_number(x509.random_serial_number()).not_valid_before(now - dt.timedelta(days=1)).not_valid_after(now + dt.timedelta(days=30))
        for ext, critical in extensions:
            b = b.add_extension(ext, critical)
        return b.sign(ca_key, hashes.SHA256()).public_bytes(serialization.Encoding.PEM)

    ca_id = x509.AuthorityKeyIdentifier.from_issuer_public_key(ca_key.public_key())
    ca = cert(name("Test CA"), ca_key.public_key(), [(x509.BasicConstraints(True, None), True), (usage(key_cert_sign=True, crl_sign=True), True), (x509.SubjectKeyIdentifier.from_public_key(ca_key.public_key()), False)])
    leaf = cert(name("Test Signer"), key.public_key(), [(x509.BasicConstraints(False, None), True), (usage(digital_signature=True), True), (x509.ExtendedKeyUsage([ExtendedKeyUsageOID.EMAIL_PROTECTION]), False), (x509.SubjectKeyIdentifier.from_public_key(key.public_key()), False), (ca_id, False)])
    private = key.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
    signer = c2pa.Signer.from_info(c2pa.C2paSignerInfo(b"es256", leaf + ca, private, None))
    manifest = {"claim_generator_info": [{"name": "veritas-test"}], "assertions": [{"label": "c2pa.actions", "data": {"actions": [{"action": "c2pa.created", "digitalSourceType": "http://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia"}]}}]}
    out = io.BytesIO()
    c2pa.Builder(json.dumps(manifest)).sign(signer, "image/jpeg", io.BytesIO(data), out)
    return out.getvalue()


def test_signed_credentials_are_validated_and_tampering_is_caught():
    pytest.importorskip("cryptography")
    signed = sign(jpeg(quality=95))
    r = inspect(signed, "image/jpeg", "image")
    assert r["credentials"]["status"] == "valid"
    assert r["credentials"]["declares_ai"]
    tampered = bytearray(signed)
    tampered[-20] ^= 0x55
    assert inspect(bytes(tampered), "image/jpeg", "image")["credentials"]["status"] == "invalid"
