const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://zueccjhzljmidnvnsitd.supabase.co';
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inp1ZWNjamh6bGptaWRudm5zaXRkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODI3NjQ0MjAsImV4cCI6MjA5ODM0MDQyMH0.D5tL94stgrrkBIeoJ3A3dOrD4BlARHMdbyRbmbF7fkM';

export async function uploadProductoImage(blob: Blob, extension = 'jpg'): Promise<string> {
  const fileName = `prod_${Date.now()}_${Math.random().toString(36).substring(2, 9)}.${extension}`;
  const uploadUrl = `${SUPABASE_URL}/storage/v1/object/productos/${fileName}`;

  const res = await fetch(uploadUrl, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
      'apikey': SUPABASE_ANON_KEY,
      'Content-Type': blob.type || 'image/jpeg',
      'x-upsert': 'true',
    },
    body: blob,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Error al subir imagen a Supabase Storage: ${errText}`);
  }

  return `${SUPABASE_URL}/storage/v1/object/public/productos/${fileName}`;
}
