import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';

const UPLOAD_DIR = path.join(process.cwd(), 'storage', 'uploads');

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export interface SaveDocumentInput {
  patientUserId: string;
  sessionId?: string;
  uploadedByUserId: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
}

/**
 * Saves an uploaded file buffer to disk and registers a PatientDocument record in PostgreSQL.
 */
export async function saveDocument(input: SaveDocumentInput) {
  const fileExt = path.extname(input.fileName) || '.bin';
  const timestamp = Date.now();
  const safeName = path.basename(input.fileName, fileExt).replace(/[^a-zA-Z0-9_-]/g, '_');
  const storageKey = `doc_${timestamp}_${safeName}${fileExt}`;
  const filePath = path.join(UPLOAD_DIR, storageKey);

  // Write file to disk
  await fs.promises.writeFile(filePath, input.buffer);

  // Create PatientDocument DB record
  const doc = await prisma.patientDocument.create({
    data: {
      patientUserId: input.patientUserId,
      sessionId: input.sessionId || null,
      fileName: input.fileName,
      storageKey,
      mimeType: input.mimeType,
      sizeBytes: BigInt(input.buffer.length),
      uploadedByUserId: input.uploadedByUserId,
    },
  });

  return {
    id: doc.id,
    patientUserId: doc.patientUserId,
    sessionId: doc.sessionId,
    fileName: doc.fileName,
    storageKey: doc.storageKey,
    mimeType: doc.mimeType,
    sizeBytes: Number(doc.sizeBytes),
    createdAt: doc.createdAt.toISOString(),
  };
}

/**
 * Fetches a document record and verifies file existence on disk for secure download.
 */
export async function getDocumentForDownload(documentId: string) {
  const doc = await prisma.patientDocument.findUnique({
    where: { id: documentId },
  });

  if (!doc) return null;

  const filePath = path.join(UPLOAD_DIR, doc.storageKey);
  if (!fs.existsSync(filePath)) {
    throw new Error('Ficheiro não encontrado no servidor.');
  }

  const fileBuffer = await fs.promises.readFile(filePath);

  return {
    patientUserId: doc.patientUserId,
    sessionId: doc.sessionId,
    uploadedByUserId: doc.uploadedByUserId,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    sizeBytes: Number(doc.sizeBytes),
    buffer: fileBuffer,
  };
}

export async function getDocumentAccessInfo(documentId: string) {
  return prisma.patientDocument.findUnique({
    where: { id: documentId },
    select: {
      patientUserId: true,
      sessionId: true,
      uploadedByUserId: true,
    },
  });
}
