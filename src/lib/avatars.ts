// Preset avatars auto-discovered from src/assets/avatars — drop any image file
// in that folder (any name) and it becomes available for random assignment.
const modules = import.meta.glob('/src/assets/avatars/*.{png,jpg,jpeg,webp,svg}', {
  eager: true,
  import: 'default',
}) as Record<string, string>;

export const PRESET_AVATARS: string[] = Object.values(modules);

export function randomPresetAvatar(): string | null {
  if (PRESET_AVATARS.length === 0) return null;
  return PRESET_AVATARS[Math.floor(Math.random() * PRESET_AVATARS.length)];
}

/** Custom upload always wins; falls back to the assigned preset, then to null (caller renders its own initial/emoji fallback). */
export function resolveAvatarUrl(
  profile: { profileImageUrl?: string | null; presetAvatarUrl?: string | null } | null | undefined
): string | null {
  if (!profile) return null;
  return profile.profileImageUrl ?? profile.presetAvatarUrl ?? null;
}
