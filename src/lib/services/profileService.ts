import prisma from '@/lib/prisma';
import { Prisma } from '@prisma/client';
import { isValidPhone, normalizePhone } from '@/lib/auth/identifier';

// ── Types ─────────────────────────────────────────────────────────────────────

export interface ProfileUpdateInput {
  professionalTitle?: string | null;
  bio?: string | null;
  licenseNumber?: string | null;
  profilePhotoUrl?: string | null;
  publicContact?: string | null;
  socialLinks?: {
    instagram?: string;
    linkedin?: string;
    facebook?: string;
    website?: string;
  } | null;
  // Pulled from the parent User record
  fullName?: string;
  email?: string;
  phone?: string;
}

export interface PublicProfileDTO {
  fullName: string;
  email: string | null;
  phone: string | null;
  professionalTitle: string | null;
  bio: string | null;
  licenseNumber: string | null;
  profilePhotoUrl: string | null;
  publicContact: string | null;
  socialLinks: Record<string, string> | null;
}

// ── Service Functions ─────────────────────────────────────────────────────────

/**
 * Fetches the psychologist's full profile (User + PsychologistProfile joined).
 * Returns null if the admin user does not exist.
 */
export async function getPsychologistProfile(userId: string): Promise<PublicProfileDTO | null> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      fullName: true,
      email: true,
      phone: true,
      psychologistProfile: {
        select: {
          professionalTitle: true,
          bio: true,
          licenseNumber: true,
          profilePhotoUrl: true,
          publicContact: true,
          socialLinks: true,
        },
      },
    },
  });

  if (!user) return null;

  const prof = user.psychologistProfile;

  return {
    fullName: user.fullName,
    email: user.email ?? null,
    phone: user.phone ?? null,
    professionalTitle: prof?.professionalTitle ?? null,
    bio: prof?.bio ?? null,
    licenseNumber: prof?.licenseNumber ?? null,
    profilePhotoUrl: prof?.profilePhotoUrl ?? null,
    publicContact: prof?.publicContact ?? null,
    socialLinks: (prof?.socialLinks as Record<string, string>) ?? null,
  };
}

/**
 * Fetches the public-facing psychologist profile.
 * Used by the public homepage — finds the first ADMIN user.
 */
export async function getPublicPsychologistProfile(): Promise<PublicProfileDTO | null> {
  const admin = await prisma.user.findFirst({
    where: { role: 'ADMIN' },
    select: {
      fullName: true,
      email: true,
      phone: true,
      psychologistProfile: {
        select: {
          professionalTitle: true,
          bio: true,
          licenseNumber: true,
          profilePhotoUrl: true,
          publicContact: true,
          socialLinks: true,
        },
      },
    },
  });

  if (!admin) return null;

  const prof = admin.psychologistProfile;

  return {
    fullName: admin.fullName,
    email: admin.email ?? null,
    phone: admin.phone ?? null,
    professionalTitle: prof?.professionalTitle ?? null,
    bio: prof?.bio ?? null,
    licenseNumber: prof?.licenseNumber ?? null,
    profilePhotoUrl: prof?.profilePhotoUrl ?? null,
    publicContact: prof?.publicContact ?? null,
    socialLinks: (prof?.socialLinks as Record<string, string>) ?? null,
  };
}

/**
 * Upserts the psychologist's profile.
 * Updates User.fullName, User.email, User.phone as well as PsychologistProfile.
 */
export async function updatePsychologistProfile(
  userId: string,
  data: ProfileUpdateInput
): Promise<PublicProfileDTO> {
  if (data.phone !== undefined && !isValidPhone(data.phone)) {
    throw new Error('O telefone deve conter apenas algarismos.');
  }
  const phone = data.phone === undefined ? undefined : normalizePhone(data.phone);

  // Update base User fields if provided
  if (data.fullName || data.email || phone) {
    await prisma.user.update({
      where: { id: userId },
      data: {
        ...(data.fullName ? { fullName: data.fullName } : {}),
        ...(data.email !== undefined ? { email: data.email } : {}),
        ...(phone !== undefined ? { phone } : {}),
      },
    });
  }

  // Upsert PsychologistProfile
  await prisma.psychologistProfile.upsert({
    where: { userId },
    create: {
      userId,
      professionalTitle: data.professionalTitle ?? null,
      bio: data.bio ?? null,
      licenseNumber: data.licenseNumber ?? null,
      profilePhotoUrl: data.profilePhotoUrl ?? null,
      publicContact: data.publicContact ?? null,
      socialLinks: data.socialLinks ?? undefined,
    },
    update: {
      ...(data.professionalTitle !== undefined ? { professionalTitle: data.professionalTitle } : {}),
      ...(data.bio !== undefined ? { bio: data.bio } : {}),
      ...(data.licenseNumber !== undefined ? { licenseNumber: data.licenseNumber } : {}),
      ...(data.profilePhotoUrl !== undefined ? { profilePhotoUrl: data.profilePhotoUrl } : {}),
      ...(data.publicContact !== undefined ? { publicContact: data.publicContact } : {}),
      ...(data.socialLinks !== undefined
        ? { socialLinks: data.socialLinks === null ? Prisma.JsonNull : data.socialLinks }
        : {}),
    },
  });

  const result = await getPsychologistProfile(userId);
  if (!result) throw new Error('Erro ao recuperar perfil após atualização.');
  return result;
}
