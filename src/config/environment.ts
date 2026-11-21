import 'dotenv/config';

export function required(name: string): string {
  const value = process.env[name];
  if (!value || value.startsWith('REPLACE_')) throw new Error(`Configure ${name} in .env before starting BugiCare.`);
  return value;
}
export function jwtSecret(): string {
  const secret = required('JWT_SECRET');
  if (secret.length < 32) throw new Error('JWT_SECRET must contain at least 32 characters.');
  return secret;
}
