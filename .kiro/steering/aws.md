---
inclusion: always
---

# AWS: restricciones de AWS Academy Learner Lab

## Reglas duras
- **No crear usuarios, grupos ni roles IAM**, ni políticas IAM propias. No está permitido en Learner Lab.
- Usar solo los roles existentes: **LabRole** (permisos de servicios) y **LabInstanceProfile** (perfil de instancia para EC2).
- **Región: us-east-1**. No usar otras regiones.
- Credenciales **temporales** (access key, secret y **session token**) copiadas desde "AWS Details" del Learner Lab. Caducan al cerrar la sesión (unas 4 h) y hay que renovarlas.
- Credenciales solo en `.env` (ignorado por git). Nunca en código, README, commits, logs ni capturas. `.env.example` solo con claves vacías.
- Antes de cada commit: confirmar que no se sube `.env` ni credenciales.

## Servicios y presupuesto
- Mantener el uso mínimo (S3 y, opcionalmente, VPC + EC2 pequeña). Evitar recursos con coste (NAT Gateway, instancias grandes). Al terminar, eliminar los recursos creados.
- Si se crean roles en CloudFormation, fallará: usar `LabInstanceProfile` por nombre en las plantillas.

## Bucket S3 de certificados
- Privado: **Block Public Access** activado en las cuatro opciones.
- Cifrado en reposo **SSE-S3 (AES256)**.
- **Versionado** habilitado.
- Bucket policy que **deniega todo tráfico sin HTTPS** (`aws:SecureTransport = false`).
- Nombre único: `certificados-donaciones-<sufijo>`; sin datos personales en la clave de los objetos (por ejemplo `certificados/<uuid>.pdf`).
- El backend sube con `@aws-sdk/client-s3` y devuelve **URL prefirmada de 5 minutos** (300 s) con `@aws-sdk/s3-request-presigner`. Nunca se expone el bucket.
- El SDK toma las credenciales de las variables de entorno (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN`) y `AWS_REGION=us-east-1`.

## Scripts
- Carpeta `scripts/aws/`: script de AWS CLI (`create-bucket.ps1` y `.sh`) o plantilla CloudFormation (`bucket.yaml`), idempotente y sin credenciales.

## Opcional (solo si da tiempo)
Plantilla CloudFormation con VPC, subred privada, EC2 con `LabInstanceProfile`, VPC Gateway Endpoint de S3 y bucket policy que solo acepte ese endpoint (`aws:SourceVpce`). Sin NAT Gateway.