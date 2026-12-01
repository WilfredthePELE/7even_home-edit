#!/usr/bin/env bash
# Setup Supabase env vars
SUPABASE_URL="https://vtxzgisjzlfwqfqdoorh.supabase.co"
SUPABASE_ANON_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZ0eHpnaXNqemxmd3FmcWRvb3JoIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTc4MjI1MCwiZXhwIjoyMDk3MzU4MjUwfQ.secqZgIsBFnRfvm3cpJyc1EbV782lr8tv1YEJRxkJWc"

# Export for current session
export SUPABASE_URL
export SUPABASE_ANON_KEY

echo "✅ Supabase env vars set"
echo "URL: $SUPABASE_URL"
echo "Key length: ${#SUPABASE_ANON_KEY} chars"
