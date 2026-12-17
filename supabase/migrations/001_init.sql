-- CoParenta (CobraTEK) — Esquema Inicial de Base de Datos
-- Incluye bóvedas cifradas personalizables, documentos y enlaces probatorios en tiempo real.

CREATE TABLE IF NOT EXISTS coparenta_vaults (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  folders TEXT[] NOT NULL DEFAULT ARRAY['General'],
  description TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coparenta_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vault TEXT NOT NULL,
  folder TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size TEXT NOT NULL,
  version TEXT DEFAULT 'v1',
  status TEXT DEFAULT 'Borrador',
  template_type TEXT,
  form_data JSONB,
  html_content TEXT,
  signature_data TEXT,
  hash_sha256 TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coparenta_shared_links (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  scope TEXT NOT NULL DEFAULT 'document',
  permission TEXT NOT NULL DEFAULT 'viewer',
  vault_name TEXT,
  document_id UUID REFERENCES coparenta_documents(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  security_code TEXT NOT NULL,
  expires_at DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE coparenta_vaults ENABLE ROW LEVEL SECURITY;
ALTER TABLE coparenta_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE coparenta_shared_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Demo public access vaults" ON coparenta_vaults FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Demo public access docs" ON coparenta_documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Demo public access links" ON coparenta_shared_links FOR ALL USING (true) WITH CHECK (true);

INSERT INTO coparenta_vaults (name, folders, description)
VALUES
  ('CoParenta_Familia', ARRAY['Acuerdos_y_Adendas', 'Ordinarios'], 'Bóveda principal para acuerdos familiares, manutención y permisos de viaje.'),
  ('CoParenta_Patrimonio', ARRAY['General', 'Bienes_Comunes'], 'Bóveda cifrada para inventarios, distribución de bienes y pólizas.')
ON CONFLICT (name) DO NOTHING;

ALTER PUBLICATION supabase_realtime ADD TABLE coparenta_shared_links;
