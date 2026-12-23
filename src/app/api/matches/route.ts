import { NextResponse } from 'next/server';
import { connection } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getCurrentUserAndProfile } from '@/lib/auth/session';
import { fetchEnrichedProfiles } from '@/lib/data/researchers';
import {
  buildSemanticMatchFromSimilarity,
  computeKeywordMatch,
} from '@/lib/ai/matching';
import type { CollaboratorMatch } from '@/types/database';

export async function GET() {
  await connection();
  const { user, profile } = await getCurrentUserAndProfile();
  if (!user || !profile) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const supabase = await createClient();
  const candidates = await fetchEnrichedProfiles({
    excludeUserId: user.id,
    limit: 60,
  });

  // Check if current user has a pgvector embedding
  const { data: myEmbeddingRow } = await supabase
    .from('user_embeddings')
    .select('embedding')
    .eq('user_id', user.id)
    .single();

  if (myEmbeddingRow?.embedding) {
    const { data: vectorMatches } = await supabase.rpc('match_researchers', {
      query_embedding: myEmbeddingRow.embedding,
      current_user_id: user.id,
      match_count: 20,
    });

    if (Array.isArray(vectorMatches) && vectorMatches.length > 0) {
      const candidateMap = new Map(candidates.map((c) => [c.id, c]));
      const matches: CollaboratorMatch[] = [];

      for (const vm of vectorMatches as { user_id: string; similarity: number }[]) {
        const cand = candidateMap.get(vm.user_id);
        if (cand) {
          matches.push(
            buildSemanticMatchFromSimilarity(profile, cand, vm.similarity)
          );
        }
      }

      if (matches.length > 0) {
        return NextResponse.json({ mode: 'semantic_pgvector', matches });
      }
    }
  }

  // Keyword & semantic-concept-cluster fallback
  const matches = candidates
    .map((cand) => computeKeywordMatch(profile, cand))
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 20);

  return NextResponse.json({ mode: 'keyword_fallback', matches });
}
