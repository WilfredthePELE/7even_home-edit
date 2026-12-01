BEGIN;
CREATE TABLE IF NOT EXISTS public.scenes (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),property_id text NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
 room_name text NOT NULL,image_url text NOT NULL,sort_order integer NOT NULL DEFAULT 0,created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS scenes_property_idx ON public.scenes(property_id);
CREATE TABLE IF NOT EXISTS public.platform_settings(key text PRIMARY KEY,value text NOT NULL DEFAULT '',updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE IF NOT EXISTS public.leads(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),name text,email text,phone text,message text,property_id text REFERENCES public.properties(id),source text,created_at timestamptz NOT NULL DEFAULT now());
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS property_ids jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new';
ALTER TABLE public.scenes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.scenes,public.platform_settings,public.leads FROM anon,authenticated;
GRANT ALL ON public.scenes,public.platform_settings,public.leads TO service_role;
INSERT INTO storage.buckets(id,name,public,file_size_limit,allowed_mime_types) VALUES
 ('property-images','property-images',true,4194304,ARRAY['image/jpeg','image/png','image/webp','image/gif']),
 ('property-tours','property-tours',true,4194304,ARRAY['video/mp4','video/webm','video/quicktime'])
ON CONFLICT(id) DO NOTHING;
COMMIT;
