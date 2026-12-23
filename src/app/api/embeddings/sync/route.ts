import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import {
  buildProfileEmbeddingText,
  generateOpenAIEmbedding,
} from '@/lib/ai/matching';
import { checkRateLimit } from '@/lib/security/rate-limit';
import type { Profile } from '@/types/database';

export async function POST() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rl = checkRateLimit(`embed:${user.id}`, 10, 60_000);
    if (!rl.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded' }, { status: 429 });
    }

    const [{ data: profile }, { data: interestRows }, { data: skillRows }] =
      await Promise.all([
        supabase
          .from('profiles')
          .select('*, campus:campuses(*), department:departments(*)')
          .eq('id', user.id)
          .single(),
        supabase
          .from('user_interests')
          .select('interest:research_interests(*)')
          .eq('user_id', user.id),
        supabase
          .from('user_skills')
          .select('proficiency, skill:skills(*)')
          .eq('user_id', user.id),
      ]);

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 });
    }

    const enriched: Profile = {
      ...(profile as Profile),
      interests: (interestRows ?? [])
        .map((r: { interest: unknown }) => r.interest)
        .filter(Boolean) as Profile['interests'],
      skills: ((skillRows ?? []) as unknown as Array<{
        proficiency: string;
        skill: Record<string, unknown> | Record<string, unknown>[] | null;
      }>)
        .map((r) => {
          const s = Array.isArray(r.skill) ? r.skill[0] : r.skill;
          return s ? { ...s, proficiency: r.proficiency } : null;
        })
        .filter(Boolean) as Profile['skills'],
    };

    const sourceText = buildProfileEmbeddingText(enriched);
    const embedding = await generateOpenAIEmbedding(sourceText);

    await supabase.from('user_embeddings').upsert({
      user_id: user.id,
      source_text: sourceText,
      embedding,
      model: embedding ? 'text-embedding-3-small' : 'keyword-fallback',
      updated_at: new Date().toISOString(),
    });

    return NextResponse.json({
      synced: true,
      mode: embedding ? 'semantic_pgvector' : 'keyword_fallback',
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to sync embeddings' },
      { status: 500 }
    );
  }
}
