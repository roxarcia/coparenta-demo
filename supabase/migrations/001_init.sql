CREATE TABLE IF NOT EXISTS coparenta_documents (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  vault TEXT NOT NULL,
  folder TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size TEXT NOT NULL,
  version TEXT DEFAULT 'v1',
  status TEXT DEFAULT 'Firmado',
  html_content TEXT,
  signature_data TEXT,
  hash_sha256 TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS coparenta_shared_links (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  token TEXT UNIQUE NOT NULL,
  document_id UUID REFERENCES coparenta_documents(id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  security_code TEXT NOT NULL,
  expires_at DATE NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE coparenta_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE coparenta_shared_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Demo public access docs" ON coparenta_documents FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Demo public access links" ON coparenta_shared_links FOR ALL USING (true) WITH CHECK (true);

ALTER PUBLICATION supabase_realtime ADD TABLE coparenta_shared_links;
